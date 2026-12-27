import logging
from contextlib import asynccontextmanager
from pathlib import Path
from typing import List

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse

from .benchmark_data import BENCHMARK_DATA
from .config import settings
from .db import (
    check_db_health,
    clear_screening_history,
    delete_screening_record,
    init_db,
    insert_screening_record,
    list_screening_history,
)
from .inference import MODEL_SPECS, registry

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("pneumonai.api")


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    registry.reload()
    yield


app = FastAPI(
    title=settings.APP_FULL_NAME,
    description=settings.APP_TAGLINE,
    version=settings.API_VERSION,
    lifespan=lifespan,
)

origins = [o.strip() for o in settings.CORS_ORIGINS.split(",")] if settings.CORS_ORIGINS != "*" else ["*"]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

ALLOWED_EXTENSIONS = {".png", ".jpg", ".jpeg", ".bmp", ".webp"}


def _validate_upload(file: UploadFile, data: bytes):
    suffix = Path(file.filename or "image.png").suffix.lower()
    if suffix and suffix not in ALLOWED_EXTENSIONS:
        raise HTTPException(status_code=400, detail="Format file harus PNG, JPG, JPEG, BMP, atau WEBP.")
    if len(data) == 0:
        raise HTTPException(status_code=400, detail="File citra kosong.")
    if len(data) > settings.MAX_UPLOAD_MB * 1024 * 1024:
        raise HTTPException(status_code=413, detail=f"Ukuran file melebihi batas {settings.MAX_UPLOAD_MB} MB.")


@app.get("/api/health")
def health():
    return {
        "status": "ok",
        "app": settings.APP_FULL_NAME,
        "tagline": settings.APP_TAGLINE,
        "database": check_db_health(),
        "inference": registry.status(),
    }


@app.get("/api/models")
def get_models():
    return registry.status()


@app.post("/api/models/reload")
def reload_models():
    return registry.reload()


@app.get("/api/benchmark")
def get_benchmark():
    return BENCHMARK_DATA


@app.get("/api/samples")
def list_samples() -> List[dict]:
    samples_dir = Path(settings.SAMPLES_DIR)
    if not samples_dir.exists():
        return []
    items = []
    for p in sorted(samples_dir.glob("*.png")):
        label = "Pneumonia" if "pneumonia" in p.stem.lower() else "Normal"
        items.append({"id": p.name, "filename": p.name, "ground_truth": label, "url": f"/api/samples/{p.name}"})
    return items


@app.get("/api/samples/{sample_id}")
def get_sample_file(sample_id: str):
    if "/" in sample_id or "\\" in sample_id or ".." in sample_id:
        raise HTTPException(status_code=400, detail="Invalid sample id")
    fpath = Path(settings.SAMPLES_DIR) / sample_id
    if not fpath.is_file():
        raise HTTPException(status_code=404, detail="Sample tidak ditemukan")
    return FileResponse(fpath, media_type="image/png")


@app.post("/api/predict")
async def predict(
    file: UploadFile = File(...),
    model_id: str = Form("hybrid_cnn_mamba"),
):
    data = await file.read()
    _validate_upload(file, data)
    try:
        res = registry.predict(data, model_id=model_id)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    record_id = insert_screening_record(
        {
            "filename": file.filename or "uploaded_cxr.png",
            "model_id": res["model"]["id"],
            "model_name": res["model"]["name"],
            "prediction_label": res["prediction"]["label"],
            "confidence": res["prediction"]["confidence"],
            "prob_normal": res["prediction"]["probabilities"]["Normal"],
            "prob_pneumonia": res["prediction"]["probabilities"]["Pneumonia"],
            "inference_time_ms": res["prediction"]["inference_time_ms"],
            "is_demo_mode": res["is_demo_mode"],
        }
    )

    return {
        "status": "success",
        "history_id": record_id,
        **res,
        "disclaimer": (
            "Hasil ini merupakan referensi pendukung berbasis AI untuk membantu tenaga medis, "
            "bukan diagnosis klinis mandiri."
        ),
    }


@app.post("/api/predict/compare")
async def predict_compare(file: UploadFile = File(...)):
    data = await file.read()
    _validate_upload(file, data)

    results = []
    for mid in MODEL_SPECS.keys():
        res = registry.predict(data, model_id=mid)
        results.append(res)

    primary = results[0]
    insert_screening_record(
        {
            "filename": file.filename or "uploaded_cxr.png",
            "model_id": "compare_all",
            "model_name": "Komparasi 3 Model (Primary: Hybrid)",
            "prediction_label": primary["prediction"]["label"],
            "confidence": primary["prediction"]["confidence"],
            "prob_normal": primary["prediction"]["probabilities"]["Normal"],
            "prob_pneumonia": primary["prediction"]["probabilities"]["Pneumonia"],
            "inference_time_ms": sum(r["prediction"]["inference_time_ms"] for r in results),
            "is_demo_mode": primary["is_demo_mode"],
        }
    )

    return {
        "status": "success",
        "filename": file.filename or "uploaded_cxr.png",
        "results": results,
        "disclaimer": (
            "Hasil ini merupakan referensi pendukung berbasis AI untuk membantu tenaga medis, "
            "bukan diagnosis klinis mandiri."
        ),
    }


@app.get("/api/history")
def get_history(limit: int = 50):
    return {"items": list_screening_history(limit=min(max(limit, 1), 200))}


@app.delete("/api/history/{record_id}")
def delete_history_item(record_id: int):
    deleted = delete_screening_record(record_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Riwayat tidak ditemukan")
    return {"status": "deleted", "id": record_id}


@app.delete("/api/history")
def delete_all_history():
    count = clear_screening_history()
    return {"status": "cleared", "deleted_count": count}
