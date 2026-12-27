import base64
import hashlib
import io
import logging
import time
from pathlib import Path
from typing import Any, Dict, List, Optional

import numpy as np
import torch
from PIL import Image

from .config import settings
from .model_architecture import (
    CLASS_NAMES,
    CNNModel,
    HybridModel,
    MAMBA_AVAILABLE,
    MambaModel,
    inference_transform,
)

logger = logging.getLogger("pneumonai.inference")

MODEL_SPECS = {
    "hybrid_cnn_mamba": {
        "name": "Hybrid CNN–Mamba",
        "cls": HybridModel,
        "files": ["hybrid_cnn_mamba_checkpoint.pth", "hybrid_cnn_mamba_weights.pth"],
        "architecture": "ResNet18 (7×7 -> 49 tokens) + Linear(512→256) + 2× MambaBlock",
        "is_default": True,
    },
    "cnn_resnet18": {
        "name": "CNN (ResNet18)",
        "cls": CNNModel,
        "files": ["cnn_resnet18_checkpoint.pth", "cnn_resnet18_weights.pth"],
        "architecture": "ImageNet-pretrained ResNet18 (1-ch grayscale)",
        "is_default": False,
    },
    "mamba": {
        "name": "Mamba-Only",
        "cls": MambaModel,
        "files": ["mamba_checkpoint.pth", "mamba_weights.pth"],
        "architecture": "Patch Embedding 16×16 (196 tokens) + 2× MambaBlock + AttnPool",
        "is_default": False,
    },
}


def _pil_to_base64(img: Image.Image) -> str:
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return "data:image/png;base64," + base64.b64encode(buf.getvalue()).decode("ascii")


def _apply_teal_amber_colormap(gray_224: Image.Image, heatmap_2d: np.ndarray) -> Image.Image:
    """Overlay a [0, 1] 2D activation map onto a 224x224 grayscale CXR image."""
    hm_img = Image.fromarray(np.uint8(np.clip(heatmap_2d, 0, 1) * 255), mode="L").resize(
        (224, 224), Image.Resampling.BILINEAR
    )
    hm = np.asarray(hm_img, dtype=np.float32) / 255.0

    # Medical cyan -> amber -> crimson colormap
    r = np.clip(1.8 * hm - 0.35, 0.0, 1.0)
    g = np.clip(1.4 * (1.0 - np.abs(hm - 0.55) * 1.8), 0.0, 1.0)
    b = np.clip(0.9 * (1.0 - hm * 1.3), 0.0, 1.0)
    heat_rgb = np.stack([r, g, b], axis=-1)

    base_rgb = np.asarray(gray_224.convert("RGB"), dtype=np.float32) / 255.0
    alpha = (0.15 + 0.50 * hm)[..., None]
    blended = np.clip((1.0 - alpha) * base_rgb + alpha * heat_rgb, 0.0, 1.0)
    return Image.fromarray(np.uint8(blended * 255), mode="RGB")


def _compute_gradcam_or_saliency(
    model_id: str,
    model: Optional[torch.nn.Module],
    tensor: torch.Tensor,
    gray_224: Image.Image,
    pred_idx: int,
) -> Optional[str]:
    """Compute real Grad-CAM for CNN/Hybrid models, or spatial lung saliency in demo mode."""
    if model is None:
        # Deterministic spatial lung-field focus preview for demo mode
        arr = np.asarray(gray_224, dtype=np.float32) / 255.0
        yy, xx = np.mgrid[0:224, 0:224]
        left_lung = np.exp(-(((xx - 78) / 34) ** 2 + ((yy - 118) / 48) ** 2))
        right_lung = np.exp(-(((xx - 146) / 34) ** 2 + ((yy - 118) / 48) ** 2))
        lung_mask = np.maximum(left_lung, right_lung)
        local_var = np.abs(arr - np.mean(arr))
        hm = lung_mask * (0.45 + 0.55 * np.clip(local_var * 2.2, 0, 1))
        if hm.max() > 0:
            hm = hm / hm.max()
        return _pil_to_base64(_apply_teal_amber_colormap(gray_224, hm))

    target_layer = None
    if model_id == "hybrid_cnn_mamba" and hasattr(model, "cnn"):
        target_layer = model.cnn[-1]
    elif model_id == "cnn_resnet18" and hasattr(model, "net") and hasattr(model.net, "layer4"):
        target_layer = model.net.layer4[-1]

    if target_layer is None:
        return None

    activations: List[torch.Tensor] = []
    gradients: List[torch.Tensor] = []

    def fwd_hook(_mod, _inp, out):
        activations.append(out.detach())

    def bwd_hook(_mod, _gin, gout):
        gradients.append(gout[0].detach())

    h1 = target_layer.register_forward_hook(fwd_hook)
    h2 = target_layer.register_full_backward_hook(bwd_hook)
    try:
        model.zero_grad(set_to_none=True)
        logits = model(tensor)
        score = logits[0, pred_idx]
        score.backward()
        if not activations or not gradients:
            return None
        act = activations[0][0]  # [C, H, W]
        grad = gradients[0][0]   # [C, H, W]
        weights = grad.mean(dim=(1, 2), keepdim=True)
        cam = torch.relu((weights * act).sum(dim=0)).cpu().numpy()
        if cam.max() > 0:
            cam = cam / cam.max()
        return _pil_to_base64(_apply_teal_amber_colormap(gray_224, cam))
    except Exception as exc:
        logger.warning("Grad-CAM failed for %s: %s", model_id, exc)
        return None
    finally:
        h1.remove()
        h2.remove()


class ModelRegistry:
    def __init__(self):
        self.device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
        self.models: Dict[str, Optional[torch.nn.Module]] = {}
        self.loaded_paths: Dict[str, Optional[str]] = {}
        self.reload()

    def reload(self) -> Dict[str, Any]:
        models_dir = Path(settings.MODELS_DIR)
        models_dir.mkdir(parents=True, exist_ok=True)

        self.models.clear()
        self.loaded_paths.clear()

        for model_id, spec in MODEL_SPECS.items():
            found_path: Optional[Path] = None
            for fname in spec["files"]:
                candidate = models_dir / fname
                if candidate.is_file():
                    found_path = candidate
                    break

            if found_path is None:
                self.models[model_id] = None
                self.loaded_paths[model_id] = None
                continue

            try:
                ckpt = torch.load(found_path, map_location=self.device, weights_only=False)
                state_dict = (
                    ckpt["model_state_dict"]
                    if isinstance(ckpt, dict) and "model_state_dict" in ckpt
                    else ckpt
                )
                instance = spec["cls"](num_classes=2)
                instance.load_state_dict(state_dict)
                instance.to(self.device).eval()
                self.models[model_id] = instance
                self.loaded_paths[model_id] = str(found_path)
                logger.info("Loaded model %s from %s", model_id, found_path)
            except Exception as exc:
                logger.error("Failed loading %s from %s: %s", model_id, found_path, exc)
                self.models[model_id] = None
                self.loaded_paths[model_id] = None

        return self.status()

    def status(self) -> Dict[str, Any]:
        loaded_count = sum(1 for m in self.models.values() if m is not None)
        return {
            "device": str(self.device),
            "mambapy_available": MAMBA_AVAILABLE,
            "models_dir": settings.MODELS_DIR,
            "ready_models_count": loaded_count,
            "demo_mode_active": loaded_count == 0,
            "models": [
                {
                    "id": mid,
                    "name": spec["name"],
                    "architecture": spec["architecture"],
                    "is_default": spec["is_default"],
                    "weights_loaded": self.models.get(mid) is not None,
                    "checkpoint_path": self.loaded_paths.get(mid),
                }
                for mid, spec in MODEL_SPECS.items()
            ],
        }

    def predict(self, image_bytes: bytes, model_id: str = "hybrid_cnn_mamba") -> Dict[str, Any]:
        if model_id not in MODEL_SPECS:
            raise ValueError(f"Model '{model_id}' tidak dikenali.")

        t0 = time.perf_counter()
        pil_img = Image.open(io.BytesIO(image_bytes)).convert("L")
        gray_224 = pil_img.resize((224, 224), Image.Resampling.BILINEAR)
        tensor = inference_transform(pil_img).unsqueeze(0).to(self.device)

        model = self.models.get(model_id)
        is_demo = model is None

        if not is_demo:
            with torch.no_grad():
                logits = model(tensor)
                probs = torch.softmax(logits, dim=1).squeeze(0).cpu().tolist()
        else:
            # Deterministic Pre-Model Readiness simulation based on image content hash & lung opacity ratio
            arr = np.asarray(gray_224, dtype=np.float32) / 255.0
            center_crop = arr[56:168, 56:168]
            opacity_score = float(np.mean(center_crop))
            digest = int(hashlib.sha256(image_bytes).hexdigest()[:8], 16) % 1000
            offset = {"hybrid_cnn_mamba": 0.04, "cnn_resnet18": 0.02, "mamba": -0.03}[model_id]
            p_pneu = float(np.clip(0.38 + opacity_score * 0.52 + (digest / 10000.0) + offset, 0.08, 0.96))
            probs = [1.0 - p_pneu, p_pneu]

        pred_idx = int(probs[1] >= probs[0])
        heatmap_b64 = _compute_gradcam_or_saliency(model_id, model, tensor, gray_224, pred_idx)
        elapsed_ms = round((time.perf_counter() - t0) * 1000.0, 2)

        return {
            "model": {
                "id": model_id,
                "name": MODEL_SPECS[model_id]["name"],
                "architecture": MODEL_SPECS[model_id]["architecture"],
                "weights_loaded": not is_demo,
            },
            "prediction": {
                "label": CLASS_NAMES[pred_idx],
                "confidence": round(float(probs[pred_idx]), 4),
                "probabilities": {
                    "Normal": round(float(probs[0]), 4),
                    "Pneumonia": round(float(probs[1]), 4),
                },
                "inference_time_ms": elapsed_ms,
            },
            "is_demo_mode": is_demo,
            "explainability": {
                "preprocessed_224_base64": _pil_to_base64(gray_224),
                "heatmap_overlay_base64": heatmap_b64,
            },
        }


registry = ModelRegistry()
