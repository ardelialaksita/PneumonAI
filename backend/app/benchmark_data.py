"""Research benchmark metrics from the Hybrid CNN-Mamba study."""

BENCHMARK_DATA = {
    "study_title": "Hybrid CNN ResNet18 and Mamba for Pneumonia Classification",
    "dataset": {
        "name": "PneumoniaMNIST (224×224 Grayscale)",
        "total_images": 5856,
        "train_val_cv_images": 5232,
        "held_out_test_images": 624,
        "cv_strategy": "Stratified 5-Fold Cross-Validation",
        "loss_function": "Class-Weighted Cross-Entropy",
        "training_stages": "Two-Stage (Stage A: Head/Mamba, Stage B: Full Network Fine-Tuning)",
        "preprocessing": "Grayscale 1-channel, 224×224, Normalize(mean=0.5, std=0.5) -> [-1, 1]",
    },
    "models": [
        {
            "id": "hybrid_cnn_mamba",
            "name": "Hybrid CNN–Mamba",
            "role": "Model Utama (Proposed)",
            "architecture": "ResNet18 (7×7 feature map -> 49 tokens) -> Linear(512→256) -> 2× MambaBlock -> GAP -> FC(2)",
            "cv_mean_acc": 96.56,
            "cv_auc_roc": 0.9949,
            "test_acc": 90.87,
            "test_recall": 100.00,
            "test_recall_fraction": "390/390",
            "test_specificity": 75.64,
            "cv_time_per_fold_s": 159.51,
            "final_training_time_s": 447.03,
            "highlight": "100% Recall (0 False Negatives pada Test Set) & CV per fold tercepat.",
        },
        {
            "id": "cnn_resnet18",
            "name": "CNN (ResNet18)",
            "role": "Baseline 1 (Transfer Learning)",
            "architecture": "ImageNet-pretrained ResNet18 (conv1 grayscale) -> GAP -> FC(2)",
            "cv_mean_acc": 97.55,
            "cv_auc_roc": 0.9973,
            "test_acc": 92.31,
            "test_recall": None,
            "test_recall_fraction": None,
            "test_specificity": 80.34,
            "cv_time_per_fold_s": None,
            "final_training_time_s": 269.62,
            "highlight": "Akurasi keseluruhan & AUC-ROC tertinggi pada CV dan Test Set.",
        },
        {
            "id": "mamba",
            "name": "Mamba-Only",
            "role": "Baseline 2 (Pure SSM)",
            "architecture": "Patch Embedding 16×16 (196 tokens) -> PosEmbed -> 2× MambaBlock -> AttnPool -> FC(2)",
            "cv_mean_acc": 93.81,
            "cv_auc_roc": 0.9847,
            "test_acc": 83.97,
            "test_recall": None,
            "test_recall_fraction": None,
            "test_specificity": None,
            "cv_time_per_fold_s": None,
            "final_training_time_s": None,
            "highlight": "Baseline State-Space Model murni dari nol tanpa ekstraksi fitur CNN.",
        },
    ],
    "clinical_note": (
        "Penelitian dievaluasi pada satu dataset publik dan belum menetapkan generalisasi eksternal "
        "maupun kesiapan klinis penuh. PneumonAI ditujukan sebagai referensi pendukung berbasis data "
        "untuk membantu tenaga medis."
    ),
}
