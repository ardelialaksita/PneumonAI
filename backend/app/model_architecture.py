"""Exact PyTorch model architectures matching the research notebook."""
import torch
import torch.nn as nn
import torchvision.models as models
from torchvision import transforms

try:
    from mambapy.mamba import MambaConfig, Mamba as MambaBlock
    MAMBA_AVAILABLE = True
except ImportError:
    MAMBA_AVAILABLE = False

    class MambaConfig:
        def __init__(self, d_model: int, n_layers: int = 2, d_state: int = 16, d_conv: int = 4):
            self.d_model = d_model
            self.n_layers = n_layers
            self.d_state = d_state
            self.d_conv = d_conv

    class MambaBlock(nn.Module):
        """Fallback stub when mambapy is not installed."""
        def __init__(self, config: MambaConfig):
            super().__init__()
            self.net = nn.Sequential(
                nn.LayerNorm(config.d_model),
                nn.Linear(config.d_model, config.d_model),
            )

        def forward(self, x):
            return x + self.net(x)


CLASS_NAMES = ["Normal", "Pneumonia"]


def make_resnet18_pretrained_grayscale(pretrained: bool = False):
    weights = models.ResNet18_Weights.DEFAULT if pretrained else None
    resnet = models.resnet18(weights=weights)
    old_conv1 = resnet.conv1
    new_conv1 = nn.Conv2d(1, 64, kernel_size=7, stride=2, padding=3, bias=False)
    with torch.no_grad():
        new_conv1.weight.copy_(old_conv1.weight.mean(dim=1, keepdim=True))
    resnet.conv1 = new_conv1
    return resnet


class CNNModel(nn.Module):
    def __init__(self, num_classes: int = 2):
        super().__init__()
        self.net = make_resnet18_pretrained_grayscale(pretrained=False)
        self.net.fc = nn.Linear(self.net.fc.in_features, num_classes)

    def forward(self, x):
        return self.net(x)


class MambaEncoder(nn.Module):
    def __init__(self, d_model: int, n_tokens: int, n_layers: int = 2):
        super().__init__()
        mamba_config = MambaConfig(d_model=d_model, n_layers=n_layers, d_state=16, d_conv=4)
        self.mamba = MambaBlock(mamba_config)
        self.pos_embed = nn.Parameter(torch.zeros(1, n_tokens, d_model))
        self.norm = nn.LayerNorm(d_model)
        self.attn_pool = nn.Linear(d_model, 1)

    def forward(self, x):
        x = x + self.pos_embed
        x = self.mamba(x)
        x = self.norm(x)
        w = torch.softmax(self.attn_pool(x), dim=1)
        return (x * w).sum(dim=1)


class MambaModel(nn.Module):
    def __init__(self, img_size: int = 224, patch_size: int = 16, in_chans: int = 1, embed_dim: int = 256, num_classes: int = 2):
        super().__init__()
        self.patch_embed = nn.Conv2d(in_chans, embed_dim, kernel_size=patch_size, stride=patch_size)
        n_tokens = (img_size // patch_size) ** 2
        self.encoder = MambaEncoder(embed_dim, n_tokens, n_layers=2)
        self.head = nn.Linear(embed_dim, num_classes)

    def forward(self, x):
        x = self.patch_embed(x)
        x = x.flatten(2).transpose(1, 2)
        x = self.encoder(x)
        return self.head(x)


class HybridModel(nn.Module):
    def __init__(self, num_classes: int = 2):
        super().__init__()
        resnet = make_resnet18_pretrained_grayscale(pretrained=False)
        self.cnn = nn.Sequential(*list(resnet.children())[:-2])
        self.feature_dim = 512
        self.mamba_dim = 256
        self.projection = nn.Linear(self.feature_dim, self.mamba_dim)
        mamba_config = MambaConfig(d_model=self.mamba_dim, n_layers=2, d_state=16, d_conv=4)
        self.mamba = MambaBlock(mamba_config)
        self.fc = nn.Linear(self.mamba_dim, num_classes)

    def forward(self, x):
        x = self.cnn(x)
        x = x.flatten(2).transpose(1, 2)
        x = self.projection(x)
        x = self.mamba(x)
        x = torch.mean(x, dim=1)
        return self.fc(x)


inference_transform = transforms.Compose([
    transforms.Grayscale(num_output_channels=1),
    transforms.Resize((224, 224)),
    transforms.ToTensor(),
    transforms.Normalize(mean=[0.5], std=[0.5]),
])
