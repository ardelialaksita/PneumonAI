"use client";

import { RefreshCw } from "lucide-react";
import { HealthResponse } from "@/types/pneumonai";

interface NavbarProps {
  health: HealthResponse | null;
  onReloadModels: () => void;
  reloading: boolean;
}

export default function Navbar({ health, onReloadModels, reloading }: NavbarProps) {
  const readyCount = health?.inference.ready_models_count ?? 0;

  return (
    <header className="fixed top-0 left-0 right-0 z-50 h-[58px] bg-[#0A0C0E]/80 backdrop-blur-[14px] hairline-b">
      <div className="mx-auto flex h-full max-w-[1320px] items-center justify-between px-5 sm:px-8">
        {/* Display Wordmark at 15px with trailing amber period */}
        <a href="#top" className="font-display text-[15px] font-800 tracking-[-0.02em] text-[#EDE7DC]">
          PneumonAI<span className="text-[#E8913C]">.</span>
        </a>

        {/* Uppercase 10.5px nav links */}
        <nav className="hidden items-center gap-7 md:flex">
          {[
            { href: "#statement", label: "Overview" },
            { href: "#screening", label: "Screening" },
            { href: "#deck", label: "CXR Deck" },
            { href: "#benchmark", label: "Benchmark" },
            { href: "#history", label: "History" },
          ].map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="label-caps text-[#9EA5A8] transition-colors hover:text-[#E8913C]"
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* Right: Status dot + Reload + One Pill Button */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onReloadModels}
            disabled={reloading}
            title="Reload PyTorch weights (.pth)"
            className="hidden items-center gap-1.5 text-[10.5px] uppercase tracking-[0.12em] text-[#9EA5A8] transition-colors hover:text-[#EDE7DC] sm:inline-flex"
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                readyCount > 0 ? "bg-[#2E6B72]" : "bg-[#E8913C]"
              }`}
            />
            <span>{readyCount > 0 ? `${readyCount}/3 Active` : "Pre-Model"}</span>
            <RefreshCw className={`h-3 w-3 ${reloading ? "animate-spin" : ""}`} />
          </button>

          <a
            href="#screening"
            className="label-caps rounded-full border border-[#EDE7DC]/30 px-4 py-1.5 text-[#EDE7DC] transition-colors hover:border-[#E8913C] hover:text-[#E8913C]"
          >
            Screen CXR
          </a>
        </div>
      </div>
    </header>
  );
}
