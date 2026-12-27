# PneumonAI

**PneumonAI (AI-Assisted Pneumonia Screening)**  
*Hybrid CNN-Mamba for Chest X-ray Analysis*

Live Demo: [https://pneumonai.ardelialaksita.my.id](https://pneumonai.ardelialaksita.my.id)

---

## Overview

**PneumonAI** is a full-stack web application implementing the research study **"Hybrid CNN ResNet18 and Mamba for Pneumonia Classification"**. It combines localized radiographic feature extraction (ImageNet-pretrained **ResNet18**, 7×7 spatial feature map → 49 tokens projected to 256 dimensions) with global spatial context modeling (**2× Mamba state-space layers**) to assist healthcare professionals in binary Chest X-Ray (CXR) screening (**Normal** vs **Pneumonia**).

> **Clinical Disclaimer:** The models were evaluated on a single public dataset (5,856 CXR images) and do not establish external generalization or standalone clinical readiness. PneumonAI is intended solely as a data-driven decision-support reference for healthcare professionals.

---

## Research Benchmark Summary

Evaluated on **5,856 grayscale CXR images (224×224)** using **Stratified 5-Fold Cross-Validation** (5,232 images) and an independent **Held-Out Test Set** (624 images), trained with class-weighted cross-entropy and two-stage optimization:

| Model | Role | 5-Fold CV Acc | CV AUC-ROC | Test Acc (n=624) | Test Recall | Specificity | CV Time / Fold |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Hybrid CNN-Mamba** | Proposed (Primary) | 96.56% | 0.9949 | 90.87% | **100.00% (390/390)** | 75.64% | **159.51 s** |
| **CNN (ResNet18)** | Baseline 1 | **97.55%** | **0.9973** | **92.31%** | - | **80.34%** | - |
| **Mamba-Only** | Baseline 2 (Pure SSM) | 93.81% | 0.9847 | 83.97% | - | - | - |

---

## Key Features

- **Screening Lightbox:** Drag-and-drop CXR upload (`PNG`, `JPG`, `JPEG`, `BMP`, `WEBP`, up to 10 MB) or quick test samples, automatic `224×224` grayscale preprocessing (`mean=[0.5], std=[0.5]`), and multi-architecture inference (`Hybrid CNN-Mamba`, `CNN ResNet18`, `Mamba-Only`, or `Compare All 3 Models`).
- **Spatial Explainability (XAI):** Real-time **Grad-CAM** heatmap overlay computed over the ResNet18 `7×7` spatial feature map, alongside `224×224` preprocessed and original image inspection layers, plus structured JSON report export.
- **Interactive Portal Hero & Throwable CXR Sample Deck:** Dark editorial radiology interface with scroll-driven portal opening and a physical, drag/keyboard-accessible sample deck (`←` / `→`) that loads cases directly into the screening workspace.
- **Model Roster, Study Benchmark & PostgreSQL History:** Persistent screening history stored in PostgreSQL with record deletion and log clearing.
- **Hot-Reload Model Registry:** Drop exported `.pth` checkpoints into `backend/models/` and click **Reload** (or call `POST /api/models/reload`) without restarting the server.

---

## Tech Stack

- **Frontend:** Next.js 15 (App Router, TypeScript), React 19, Tailwind CSS v4, Lucide Icons (`Syne` + `Sora` typography)
- **Backend:** Python 3.10+, FastAPI, Uvicorn, Pydantic v2
- **Deep Learning:** PyTorch, Torchvision, `mambapy`, Pillow, NumPy
- **Database:** PostgreSQL (`psycopg2-binary`)

---

## Project Structure

```text
PneumonAI/
├── backend/
│   ├── app/
│   │   ├── main.py                # FastAPI routes & lifespan
│   │   ├── config.py              # Pydantic settings (.env)
│   │   ├── db.py                  # PostgreSQL schema & queries
│   │   ├── model_architecture.py  # HybridModel, CNNModel, MambaModel
│   │   ├── inference.py           # ModelRegistry, preprocessing & Grad-CAM
│   │   └── benchmark_data.py      # Research evaluation metrics
│   ├── models/                    # Place *.pth checkpoints here (gitignored)
│   ├── samples/                   # Representative 224x224 CXR test samples
│   ├── .env.example               # Environment variable template
│   └── requirements.txt
└── frontend/
    ├── public/
    │   └── hero-lungs.jpg         # High-resolution PA Chest X-Ray hero backdrop
    ├── src/
    │   ├── app/                   # Next.js layout, global styles & main page
    │   ├── components/            # Navbar, PortalHero, StatementFold, ScreeningWorkspace, ThrowableDeck, BenchmarkView, HistoryView
    │   └── types/                 # TypeScript API contracts
    ├── next.config.ts
    └── package.json
```

---

## Local Setup

### 1. Backend (FastAPI + PyTorch + PostgreSQL)

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

Create your local `.env` from `.env.example` (never commit `.env`):

```bash
cp .env.example .env
# Edit DATABASE_URL to match your PostgreSQL instance
```

Place your exported model checkpoints into `backend/models/`:
- `hybrid_cnn_mamba_checkpoint.pth`
- `cnn_resnet18_checkpoint.pth`
- `mamba_checkpoint.pth`

*(If checkpoints are not present yet, the backend automatically starts in Pre-Model Readiness / Demo mode.)*

Run the API server:

```bash
uvicorn app.main:app --host 127.0.0.1 --port 8130 --reload
```

### 2. Frontend (Next.js)

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:3000`. API calls to `/api/*` are proxied to `BACKEND_INTERNAL_URL` (defaults to `http://127.0.0.1:8130`).

---

## API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Service health, PostgreSQL status, and loaded models |
| `GET` | `/api/models` | List available model architectures and checkpoint status |
| `POST` | `/api/models/reload` | Hot-reload `.pth` checkpoints from `backend/models/` |
| `POST` | `/api/predict` | Single-model CXR inference + Grad-CAM overlay |
| `POST` | `/api/predict/compare` | Parallel inference across all 3 architectures |
| `GET` | `/api/benchmark` | Study evaluation metrics (5-Fold CV & Test Set) |
| `GET` | `/api/samples` | List built-in test CXR samples |
| `GET` / `DELETE` | `/api/history` | Retrieve or clear PostgreSQL screening logs |
