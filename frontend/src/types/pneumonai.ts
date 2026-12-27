export interface ModelInfo {
  id: string;
  name: string;
  architecture: string;
  is_default: boolean;
  weights_loaded: boolean;
  checkpoint_path?: string | null;
}

export interface HealthResponse {
  status: string;
  app: string;
  tagline: string;
  database: {
    connected: boolean;
    total_records?: number;
    error?: string;
  };
  inference: {
    device: string;
    mambapy_available: boolean;
    models_dir: string;
    ready_models_count: number;
    demo_mode_active: boolean;
    models: ModelInfo[];
  };
}

export interface PredictionResult {
  model: {
    id: string;
    name: string;
    architecture: string;
    weights_loaded: boolean;
  };
  prediction: {
    label: "Normal" | "Pneumonia";
    confidence: number;
    probabilities: {
      Normal: number;
      Pneumonia: number;
    };
    inference_time_ms: number;
  };
  is_demo_mode: boolean;
  explainability: {
    preprocessed_224_base64: string;
    heatmap_overlay_base64: string | null;
  };
}

export interface PredictResponse extends PredictionResult {
  status: string;
  history_id?: number | null;
  disclaimer: string;
}

export interface CompareResponse {
  status: string;
  filename: string;
  results: PredictionResult[];
  disclaimer: string;
}

export interface SampleItem {
  id: string;
  filename: string;
  ground_truth: "Normal" | "Pneumonia";
  url: string;
}

export interface HistoryItem {
  id: number;
  created_at: string;
  filename: string;
  model_id: string;
  model_name: string;
  prediction_label: string;
  confidence: number;
  prob_normal: number;
  prob_pneumonia: number;
  inference_time_ms: number;
  is_demo_mode: boolean;
}

export interface BenchmarkModel {
  id: string;
  name: string;
  role: string;
  architecture: string;
  cv_mean_acc: number;
  cv_auc_roc: number;
  test_acc: number;
  test_recall: number | null;
  test_recall_fraction: string | null;
  test_specificity: number | null;
  cv_time_per_fold_s: number | null;
  final_training_time_s: number | null;
  highlight: string;
}

export interface BenchmarkData {
  study_title: string;
  dataset: {
    name: string;
    total_images: number;
    train_val_cv_images: number;
    held_out_test_images: number;
    cv_strategy: string;
    loss_function: string;
    training_stages: string;
    preprocessing: string;
  };
  models: BenchmarkModel[];
  clinical_note: string;
}
