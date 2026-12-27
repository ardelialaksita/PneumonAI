"use client";

import { useEffect, useRef, useState } from "react";
import { Download, Loader2, UploadCloud } from "lucide-react";
import {
  CompareResponse,
  HealthResponse,
  PredictResponse,
  PredictionResult,
  SampleItem,
} from "@/types/pneumonai";

interface ScreeningWorkspaceProps {
  health: HealthResponse | null;
  samples: SampleItem[];
  externalSample: SampleItem | null;
  onAnalysisComplete: () => void;
}

type ModelSelection = "hybrid_cnn_mamba" | "cnn_resnet18" | "mamba" | "compare_all";
type VisualLayer = "heatmap" | "preprocessed" | "original";

export default function ScreeningWorkspace({
  health,
  samples,
  externalSample,
  onAnalysisComplete,
}: ScreeningWorkspaceProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [modelSelection, setModelSelection] = useState<ModelSelection>("hybrid_cnn_mamba");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [singleResult, setSingleResult] = useState<PredictResponse | null>(null);
  const [compareResult, setCompareResult] = useState<CompareResponse | null>(null);
  const [visualLayer, setVisualLayer] = useState<VisualLayer>("heatmap");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFilePick = (file: File) => {
    setError(null);
    setSelectedFile(file);
    setSingleResult(null);
    setCompareResult(null);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleSamplePick = async (sample: SampleItem) => {
    try {
      setError(null);
      const res = await fetch(sample.url);
      const blob = await res.blob();
      const file = new File([blob], sample.filename, { type: "image/png" });
      handleFilePick(file);
    } catch {
      setError("Gagal memuat citra contoh dari server.");
    }
  };

  useEffect(() => {
    if (externalSample) {
      handleSamplePick(externalSample);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [externalSample]);

  const handleAnalyze = async () => {
    if (!selectedFile) {
      setError("Silakan unggah atau pilih citra Chest X-Ray terlebih dahulu.");
      return;
    }
    setLoading(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append("file", selectedFile);

      if (modelSelection === "compare_all") {
        const res = await fetch("/api/predict/compare", {
          method: "POST",
          body: formData,
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err.detail || "Gagal memproses komparasi model.");
        }
        const data: CompareResponse = await res.json();
        setCompareResult(data);
        setSingleResult(null);
      } else {
        formData.append("model_id", modelSelection);
        const res = await fetch("/api/predict", {
          method: "POST",
          body: formData,
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err.detail || "Gagal memproses analisis citra.");
        }
        const data: PredictResponse = await res.json();
        setSingleResult(data);
        setCompareResult(null);
      }
      onAnalysisComplete();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Terjadi kesalahan saat inferensi.");
    } finally {
      setLoading(false);
    }
  };

  const handleExportJson = () => {
    const payload = singleResult || compareResult;
    if (!payload) return;
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `pneumonai_report_${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const activePrimary: PredictionResult | null =
    singleResult || (compareResult ? compareResult.results[0] : null);
  const isPneumonia = activePrimary?.prediction.label === "Pneumonia";

  const getVisualImageSrc = (): string | null => {
    if (!activePrimary) return previewUrl;
    if (visualLayer === "heatmap" && activePrimary.explainability.heatmap_overlay_base64) {
      return activePrimary.explainability.heatmap_overlay_base64;
    }
    if (visualLayer === "preprocessed") {
      return activePrimary.explainability.preprocessed_224_base64;
    }
    return previewUrl;
  };

  return (
    <section id="screening" className="bg-[#0A0C0E] py-24 hairline-b">
      <div className="mx-auto max-w-[1320px] px-5 sm:px-8">
        {/* Section Header */}
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4 pb-6 hairline-b">
          <div>
            <p className="label-caps text-[#E8913C]">02 // Screening Lightbox</p>
            <h2 className="font-display mt-2 text-3xl font-700 text-[#EDE7DC] sm:text-4xl">
              Chest X-Ray Analysis
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs text-[#9EA5A8]">
            <span className="inline-flex items-center gap-2">
              <span
                className={`h-2 w-2 rounded-full ${
                  health?.inference.demo_mode_active ? "bg-[#E8913C]" : "bg-[#2E6B72]"
                }`}
              />
              {health?.inference.demo_mode_active
                ? "Pre-Model Readiness (Demo Mode - awaiting .pth)"
                : `${health?.inference.ready_models_count}/3 PyTorch Checkpoints Active`}
            </span>
          </div>
        </div>

        {/* Two-Column Clean Hairline Workspace */}
        <div className="grid gap-10 lg:grid-cols-12">
          {/* Left Column: Upload & Model Selector */}
          <div className="space-y-8 lg:col-span-5">
            {/* Upload Dropzone */}
            <div>
              <div className="mb-3 flex items-center justify-between">
                <span className="label-caps text-[#9EA5A8]">01. Input Radiograph</span>
                <span className="label-caps text-[#6C7378]">PNG / JPG • 224×224</span>
              </div>

              <div
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  if (e.dataTransfer.files?.[0]) handleFilePick(e.dataTransfer.files[0]);
                }}
                className="flex cursor-pointer flex-col items-center justify-center border border-dashed border-[#EDE7DC]/25 bg-[#101317] px-6 py-8 text-center transition-colors hover:border-[#E8913C]"
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/jpg,image/bmp,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files?.[0]) handleFilePick(e.target.files[0]);
                  }}
                />
                {previewUrl ? (
                  <div className="space-y-3">
                    <img
                      src={previewUrl}
                      alt="Preview CXR"
                      className="mx-auto h-40 w-40 border border-[#EDE7DC]/15 bg-[#0A0C0E] object-contain"
                    />
                    <p className="font-display text-sm font-700 text-[#EDE7DC]">
                      {selectedFile?.name}
                    </p>
                    <p className="label-caps text-[#6C7378]">Click or drop to replace</p>
                  </div>
                ) : (
                  <>
                    <UploadCloud className="mb-3 h-7 w-7 text-[#9EA5A8]" />
                    <p className="font-display text-base font-600 text-[#EDE7DC]">
                      Drop Chest X-Ray here
                    </p>
                    <p className="mt-1 text-xs text-[#6C7378]">
                      or click to browse local file (max 10 MB)
                    </p>
                  </>
                )}
              </div>

              {/* Sample Quick Strip */}
              {samples.length > 0 && (
                <div className="mt-4">
                  <p className="label-caps mb-2 text-[#6C7378]">Quick Test Samples</p>
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                    {samples.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => handleSamplePick(s)}
                        className={`border p-1 text-left transition-colors ${
                          selectedFile?.name === s.filename
                            ? "border-[#E8913C] bg-[#101317]"
                            : "border-[#EDE7DC]/13 bg-[#101317] hover:border-[#EDE7DC]/40"
                        }`}
                      >
                        <img
                          src={s.url}
                          alt={s.filename}
                          className="h-11 w-full bg-[#0A0C0E] object-cover"
                        />
                        <span
                          className={`mt-1 block truncate text-center text-[9.5px] uppercase tracking-wider ${
                            s.ground_truth === "Pneumonia" ? "text-[#E8913C]" : "text-[#2E6B72]"
                          }`}
                        >
                          {s.ground_truth}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Model Selector (Hairline rows) */}
            <div>
              <p className="label-caps mb-3 text-[#9EA5A8]">02. Select Architecture</p>
              <div className="hairline-t">
                {[
                  {
                    id: "hybrid_cnn_mamba" as ModelSelection,
                    title: "Hybrid CNN–Mamba",
                    meta: "ResNet18 7×7 + 2× MambaBlock • 100% Recall",
                    tag: "Primary",
                  },
                  {
                    id: "cnn_resnet18" as ModelSelection,
                    title: "CNN (ResNet18)",
                    meta: "ImageNet-pretrained • 92.31% Test Acc",
                    tag: "Baseline",
                  },
                  {
                    id: "mamba" as ModelSelection,
                    title: "Mamba-Only",
                    meta: "16×16 Patches (196 tokens) • Pure SSM",
                    tag: "Baseline",
                  },
                  {
                    id: "compare_all" as ModelSelection,
                    title: "Compare All 3 Models",
                    meta: "Run parallel inference across all architectures",
                    tag: "Benchmark",
                  },
                ].map((opt) => {
                  const selected = modelSelection === opt.id;
                  return (
                    <label
                      key={opt.id}
                      className={`flex cursor-pointer items-center justify-between gap-3 py-3.5 px-3 hairline-b transition-colors ${
                        selected ? "bg-[#101317]" : "hover:bg-[#101317]/60"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className={`h-2 w-2 rounded-full ${
                            selected ? "bg-[#E8913C]" : "border border-[#6C7378]"
                          }`}
                        />
                        <input
                          type="radio"
                          name="modelSelection"
                          checked={selected}
                          onChange={() => setModelSelection(opt.id)}
                          className="sr-only"
                        />
                        <div>
                          <div className="font-display text-sm font-700 text-[#EDE7DC]">
                            {opt.title}
                          </div>
                          <div className="text-xs text-[#6C7378]">{opt.meta}</div>
                        </div>
                      </div>
                      <span
                        className={`label-caps ${
                          selected ? "text-[#E8913C]" : "text-[#6C7378]"
                        }`}
                      >
                        {opt.tag}
                      </span>
                    </label>
                  );
                })}
              </div>

              {error && (
                <p className="mt-3 border-l-2 border-[#E8913C] pl-3 text-xs text-[#E8913C]">
                  {error}
                </p>
              )}

              <button
                type="button"
                onClick={handleAnalyze}
                disabled={loading || !selectedFile}
                className="label-caps mt-6 flex w-full items-center justify-center gap-2 rounded-full border border-[#E8913C] py-3.5 text-[#E8913C] transition-colors hover:bg-[#E8913C] hover:text-[#0A0C0E] disabled:cursor-not-allowed disabled:opacity-40"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Analyzing Radiograph...</span>
                  </>
                ) : (
                  <span>Run Screening Analysis</span>
                )}
              </button>
            </div>
          </div>

          {/* Right Column: Result & Explainability */}
          <div className="border border-[#EDE7DC]/13 bg-[#101317] p-6 lg:col-span-7 flex flex-col justify-between min-h-[540px]">
            {!activePrimary ? (
              <div className="flex flex-1 flex-col items-center justify-center py-16 text-center">
                <span className="h-2.5 w-2.5 rounded-full bg-[#2E6B72]" />
                <h3 className="font-display mt-4 text-xl font-700 text-[#EDE7DC]">
                  Awaiting Chest X-Ray Input
                </h3>
                <p className="mt-2 max-w-sm text-xs leading-relaxed text-[#6C7378]">
                  Upload a Chest X-Ray image or select a test sample on the left, then run
                  screening analysis to inspect classification probabilities and Grad-CAM spatial
                  activation.
                </p>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Header */}
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 hairline-b">
                  <div>
                    <span className="label-caps text-[#9EA5A8]">
                      {activePrimary.is_demo_mode
                        ? "Pre-Model Simulation"
                        : "PyTorch Inference Output"}
                    </span>
                    <h3 className="font-display mt-1 text-xl font-700 text-[#EDE7DC]">
                      {activePrimary.model.name}
                    </h3>
                  </div>

                  <button
                    type="button"
                    onClick={handleExportJson}
                    className="label-caps inline-flex items-center gap-1.5 rounded-full border border-[#EDE7DC]/25 px-3.5 py-1.5 text-[#EDE7DC] transition-colors hover:border-[#E8913C] hover:text-[#E8913C]"
                  >
                    <Download className="h-3 w-3" />
                    Export JSON
                  </button>
                </div>

                {/* Primary Outcome (Accent strictly on type, dot, or rule) */}
                <div
                  className={`flex flex-wrap items-center justify-between gap-4 border-l-2 bg-[#0A0C0E] p-5 ${
                    isPneumonia ? "border-[#E8913C]" : "border-[#2E6B72]"
                  }`}
                >
                  <div>
                    <p className="label-caps text-[#6C7378]">Classification</p>
                    <p
                      className={`font-display mt-1 text-3xl font-800 ${
                        isPneumonia ? "text-[#E8913C]" : "text-[#2E6B72]"
                      }`}
                    >
                      {activePrimary.prediction.label.toUpperCase()}
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="label-caps text-[#6C7378]">Confidence</p>
                    <p className="font-display mt-1 text-3xl font-800 text-[#EDE7DC]">
                      {(activePrimary.prediction.confidence * 100).toFixed(2)}%
                    </p>
                    <p className="text-[11px] text-[#6C7378]">
                      Latency: {activePrimary.prediction.inference_time_ms} ms
                    </p>
                  </div>
                </div>

                {/* Probabilities */}
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="border border-[#EDE7DC]/13 bg-[#0A0C0E] p-3.5">
                    <div className="mb-2 flex justify-between text-xs">
                      <span className="label-caps text-[#2E6B72]">● Normal</span>
                      <span className="font-semibold text-[#EDE7DC]">
                        {(activePrimary.prediction.probabilities.Normal * 100).toFixed(2)}%
                      </span>
                    </div>
                    <div className="h-1 w-full bg-[#101317]">
                      <div
                        className="h-full bg-[#2E6B72]"
                        style={{
                          width: `${activePrimary.prediction.probabilities.Normal * 100}%`,
                        }}
                      />
                    </div>
                  </div>

                  <div className="border border-[#EDE7DC]/13 bg-[#0A0C0E] p-3.5">
                    <div className="mb-2 flex justify-between text-xs">
                      <span className="label-caps text-[#E8913C]">● Pneumonia</span>
                      <span className="font-semibold text-[#EDE7DC]">
                        {(activePrimary.prediction.probabilities.Pneumonia * 100).toFixed(2)}%
                      </span>
                    </div>
                    <div className="h-1 w-full bg-[#101317]">
                      <div
                        className="h-full bg-[#E8913C]"
                        style={{
                          width: `${activePrimary.prediction.probabilities.Pneumonia * 100}%`,
                        }}
                      />
                    </div>
                  </div>
                </div>

                {/* Visual Layer Inspector */}
                <div className="border border-[#EDE7DC]/13 bg-[#0A0C0E] p-4">
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-2 pb-3 hairline-b">
                    <span className="label-caps text-[#9EA5A8]">Spatial Explainability (XAI)</span>
                    <div className="flex gap-4">
                      {[
                        { key: "heatmap" as VisualLayer, label: "Grad-CAM" },
                        { key: "preprocessed" as VisualLayer, label: "224×224" },
                        { key: "original" as VisualLayer, label: "Original" },
                      ].map((tab) => (
                        <button
                          key={tab.key}
                          type="button"
                          onClick={() => setVisualLayer(tab.key)}
                          className={`label-caps transition-colors ${
                            visualLayer === tab.key
                              ? "text-[#E8913C]"
                              : "text-[#6C7378] hover:text-[#EDE7DC]"
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-col items-center gap-6 sm:flex-row">
                    {getVisualImageSrc() && (
                      <img
                        src={getVisualImageSrc()!}
                        alt="Visualisasi CXR"
                        className="h-52 w-52 border border-[#EDE7DC]/15 bg-black object-contain"
                      />
                    )}
                    <div className="space-y-2 text-xs text-[#9EA5A8]">
                      <p className="label-caps text-[#EDE7DC]">Layer Notes</p>
                      <p className="leading-relaxed">
                        {visualLayer === "heatmap"
                          ? "Spatial activation map computed over the ResNet18 7×7 feature grid prior to Mamba token projection."
                          : visualLayer === "preprocessed"
                          ? "Standardized 1-channel grayscale tensor (224×224, mean=0.5, std=0.5 → [-1, 1])."
                          : "Unmodified input radiograph prior to model preprocessing."}
                      </p>
                      <p className="pt-1 text-[11px] text-[#6C7378]">
                        {activePrimary.model.architecture}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Multi-Model Comparison Table */}
                {compareResult && (
                  <div className="pt-2">
                    <p className="label-caps mb-3 text-[#9EA5A8]">3-Model Comparison</p>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="hairline-b text-[#6C7378]">
                            <th className="label-caps py-2 pr-3">Model</th>
                            <th className="label-caps py-2 pr-3">Prediction</th>
                            <th className="label-caps py-2 pr-3">Confidence</th>
                            <th className="label-caps py-2">Latency</th>
                          </tr>
                        </thead>
                        <tbody>
                          {compareResult.results.map((r) => (
                            <tr key={r.model.id} className="hairline-b last:border-0">
                              <td className="font-display py-2.5 pr-3 font-700 text-[#EDE7DC]">
                                {r.model.name}
                              </td>
                              <td
                                className={`label-caps py-2.5 pr-3 ${
                                  r.prediction.label === "Pneumonia"
                                    ? "text-[#E8913C]"
                                    : "text-[#2E6B72]"
                                }`}
                              >
                                ● {r.prediction.label}
                              </td>
                              <td className="py-2.5 pr-3 text-[#EDE7DC]">
                                {(r.prediction.confidence * 100).toFixed(2)}%
                              </td>
                              <td className="py-2.5 text-[#6C7378]">
                                {r.prediction.inference_time_ms} ms
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
