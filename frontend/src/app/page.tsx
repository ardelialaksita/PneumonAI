"use client";

import { useCallback, useEffect, useState } from "react";
import BenchmarkView from "@/components/BenchmarkView";
import HistoryView from "@/components/HistoryView";
import Navbar from "@/components/Navbar";
import PortalHero from "@/components/PortalHero";
import ScreeningWorkspace from "@/components/ScreeningWorkspace";
import StatementFold from "@/components/StatementFold";
import ThrowableDeck from "@/components/ThrowableDeck";
import { BenchmarkData, HealthResponse, HistoryItem, SampleItem } from "@/types/pneumonai";

export default function HomePage() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [samples, setSamples] = useState<SampleItem[]>([]);
  const [benchmark, setBenchmark] = useState<BenchmarkData | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [reloading, setReloading] = useState(false);
  const [externalSample, setExternalSample] = useState<SampleItem | null>(null);

  const fetchHealth = useCallback(async () => {
    try {
      const res = await fetch("/api/health");
      if (res.ok) setHealth(await res.json());
    } catch {
      /* ignore transient */
    }
  }, []);

  const fetchHistory = useCallback(async () => {
    try {
      const res = await fetch("/api/history?limit=50");
      if (res.ok) {
        const data = await res.json();
        setHistory(data.items || []);
      }
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    fetchHealth();
    fetchHistory();
    fetch("/api/samples")
      .then((r) => (r.ok ? r.json() : []))
      .then(setSamples)
      .catch(() => {});
    fetch("/api/benchmark")
      .then((r) => (r.ok ? r.json() : null))
      .then(setBenchmark)
      .catch(() => {});
  }, [fetchHealth, fetchHistory]);

  const handleReloadModels = async () => {
    setReloading(true);
    try {
      await fetch("/api/models/reload", { method: "POST" });
      await fetchHealth();
    } finally {
      setReloading(false);
    }
  };

  const handleDeleteHistory = async (id: number) => {
    await fetch(`/api/history/${id}`, { method: "DELETE" });
    fetchHistory();
  };

  const handleClearHistory = async () => {
    await fetch("/api/history", { method: "DELETE" });
    fetchHistory();
  };

  return (
    <div className="min-h-screen bg-[#0A0C0E] text-[#EDE7DC]">
      <Navbar
        health={health}
        onReloadModels={handleReloadModels}
        reloading={reloading}
      />

      <main>
        {/* 1. Portal Hero */}
        <PortalHero />

        {/* 2. Statement Fold */}
        <StatementFold />

        {/* 3. Screening Workspace */}
        <ScreeningWorkspace
          health={health}
          samples={samples}
          externalSample={externalSample}
          onAnalysisComplete={fetchHistory}
        />

        {/* 4. Throwable CXR Sample Deck */}
        <ThrowableDeck samples={samples} onLoadSample={(s) => setExternalSample(s)} />

        {/* 5. Roster & Benchmark Table */}
        <BenchmarkView benchmark={benchmark} />

        {/* 6. PostgreSQL History */}
        <HistoryView
          items={history}
          onDelete={handleDeleteHistory}
          onClearAll={handleClearHistory}
        />
      </main>

      {/* Close Section with full-width cropped wordmark */}
      <footer className="overflow-hidden bg-[#101317] pt-20">
        <div className="mx-auto max-w-[1320px] px-5 sm:px-8">
          <div className="flex flex-wrap items-end justify-between gap-8 pb-12 hairline-b">
            <div className="max-w-lg space-y-3">
              <h2 className="font-display text-3xl font-700 text-[#EDE7DC] sm:text-4xl">
                Data-driven reference for clinical screening.
              </h2>
              <p className="text-xs leading-relaxed text-[#6C7378]">
                Evaluated on one public dataset (5,856 CXR images). Results do not establish
                external generalization or standalone clinical readiness and are intended solely
                to support healthcare professionals.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <a
                href="#screening"
                className="label-caps rounded-full border border-[#E8913C] px-5 py-2.5 text-[#E8913C] transition-colors hover:bg-[#E8913C] hover:text-[#0A0C0E]"
              >
                Open Screening
              </a>
              <button
                type="button"
                onClick={handleReloadModels}
                className="label-caps rounded-full border border-[#EDE7DC]/25 px-5 py-2.5 text-[#EDE7DC] transition-colors hover:border-[#EDE7DC]"
              >
                Reload Weights
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 py-5 text-[11px] text-[#6C7378]">
            <span>PneumonAI (AI-Assisted Pneumonia Screening)</span>
            <span>Hybrid CNN-Mamba for Chest X-ray Analysis</span>
          </div>
        </div>

        {/* Full-width wordmark translated down slightly so page edge crops it */}
        <div className="mt-4 select-none text-center">
          <div
            className="font-display whitespace-nowrap text-[17vw] font-800 leading-[0.82] tracking-[-0.03em] text-[#EDE7DC]"
            style={{ transform: "translateY(14%)" }}
          >
            PneumonAI<span className="text-[#E8913C]">.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
