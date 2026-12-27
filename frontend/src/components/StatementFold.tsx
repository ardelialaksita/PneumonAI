"use client";

import { useEffect, useRef, useState } from "react";

export default function StatementFold() {
  const ref = useRef<HTMLElement>(null);
  const [drift, setDrift] = useState(0);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mq.matches) return;

    let rafId = 0;
    const onScroll = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        const el = ref.current;
        if (!el) return;
        const rect = el.getBoundingClientRect();
        const progress = (window.innerHeight - rect.top) / (window.innerHeight + el.offsetHeight);
        setDrift(Math.min(1, Math.max(0, progress)));
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  return (
    <section
      id="statement"
      ref={ref}
      className="relative flex min-h-[82vh] items-center overflow-hidden bg-[#101317] py-20 hairline-t hairline-b"
    >
      {/* Circular CXR floating off right edge, drifting & rotating on scroll */}
      <div
        className="pointer-events-none absolute -right-24 top-1/2 h-[420px] w-[420px] -translate-y-1/2 overflow-hidden rounded-full hairline-all opacity-25 sm:-right-16 sm:h-[520px] sm:w-[520px]"
        style={{
          transform: `translateY(calc(-50% + ${(drift - 0.5) * -60}px)) rotate(${drift * 28}deg)`,
        }}
      >
        <img
          src="/hero-lungs.jpg"
          alt="Circular CXR Field"
          className="h-full w-full object-cover grayscale contrast-125"
        />
      </div>

      <div className="relative z-10 mx-auto w-full max-w-[1320px] px-5 sm:px-8">
        <div className="flex items-start justify-between gap-8">
          <div className="w-full max-w-4xl">
            <p className="label-caps text-[#2E6B72]">01 // Clinical Decision Support</p>
            <h2
              className="font-display mt-5 max-w-[22ch] font-700 leading-[1.08] text-[#EDE7DC]"
              style={{ fontSize: "clamp(28px, 3.8vw, 54px)" }}
            >
              Local radiographic detail meets{" "}
              <span className="text-[#E8913C]">global spatial context</span> for pneumonia
              screening.
            </h2>

            {/* Balanced bottom grid: description + study evidence figures */}
            <div className="mt-10 grid gap-8 pt-8 hairline-t md:grid-cols-12">
              <p className="text-sm leading-relaxed text-[#9EA5A8] md:col-span-6">
                Evaluating 5,856 Chest X-Ray images at 224×224 resolution, PneumonAI pairs
                ImageNet-pretrained ResNet18 feature extraction (7×7 feature map converted into 49
                spatial tokens, projected to 256 dimensions) with two Mamba state-space layers -
                providing a fast, data-driven reference to support healthcare professionals.
              </p>

              <div className="grid grid-cols-2 gap-x-6 gap-y-5 md:col-span-6">
                <div className="border-l border-[#EDE7DC]/15 pl-4">
                  <p className="label-caps text-[#6C7378]">Dataset</p>
                  <p className="font-display mt-1 text-2xl font-700 text-[#EDE7DC]">5,856</p>
                  <p className="text-[11px] text-[#9EA5A8]">5,232 CV + 624 Test CXR</p>
                </div>
                <div className="border-l border-[#E8913C]/60 pl-4">
                  <p className="label-caps text-[#E8913C]">Hybrid Recall</p>
                  <p className="font-display mt-1 text-2xl font-700 text-[#EDE7DC]">100%</p>
                  <p className="text-[11px] text-[#9EA5A8]">390 / 390 Test Pneumonia</p>
                </div>
                <div className="border-l border-[#2E6B72]/70 pl-4">
                  <p className="label-caps text-[#2E6B72]">CV AUC-ROC</p>
                  <p className="font-display mt-1 text-2xl font-700 text-[#EDE7DC]">0.9949</p>
                  <p className="text-[11px] text-[#9EA5A8]">96.56% Mean CV Accuracy</p>
                </div>
                <div className="border-l border-[#EDE7DC]/15 pl-4">
                  <p className="label-caps text-[#6C7378]">CV Speed / Fold</p>
                  <p className="font-display mt-1 text-2xl font-700 text-[#EDE7DC]">159.51 s</p>
                  <p className="text-[11px] text-[#9EA5A8]">Fastest among 3 models</p>
                </div>
              </div>
            </div>
          </div>

          <div className="font-display outlined-numeral hidden select-none text-[140px] font-800 leading-none lg:block">
            01
          </div>
        </div>
      </div>
    </section>
  );
}
