from pathlib import Path
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    APP_NAME: str = "PneumonAI"
    APP_FULL_NAME: str = "PneumonAI (AI-Assisted Pneumonia Screening)"
    APP_TAGLINE: str = "Hybrid CNN-Mamba for Chest X-ray Analysis"
    API_VERSION: str = "1.0.0"

    DATABASE_URL: str = "postgresql://pneumonai_user:pneumonai_pass@127.0.0.1:5432/pneumonai_db"
    MODELS_DIR: str = str(Path(__file__).resolve().parent.parent / "models")
    SAMPLES_DIR: str = str(Path(__file__).resolve().parent.parent / "samples")

    CORS_ORIGINS: str = "*"
    MAX_UPLOAD_MB: int = 10

    model_config = {"env_file": ".env", "extra": "ignore"}


settings = Settings()
