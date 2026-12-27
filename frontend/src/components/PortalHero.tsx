"use client";

import { useEffect, useRef, useState } from "react";

export default function PortalHero() {
  const sectionRef = useRef<HTMLElement>(null);
  const [progress, setProgress] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    if (mq.matches) {
      setProgress(1);
      return;
    }

    let rafId = 0;
    const onScroll = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        const el = sectionRef.current;
        if (!el) return;
        const rect = el.getBoundingClientRect();
        const scrollable = el.offsetHeight - window.innerHeight;
        if (scrollable <= 0) return;
        const raw = -rect.top / scrollable;
        setProgress(Math.min(1, Math.max(0, raw)));
      });
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  const p = reducedMotion ? 1 : progress;
  const imgScale = 1.14 - 0.14 * p;
  const duotoneOpacity = 0.36 * p;
  const panelShift = p * 105; // clears 52% panel width completely
  const titleScale = 1 + 0.22 * p;
  const titleTracking = -0.01 - 0.032 * p; // tightens as it grows
  const halfShift = p * 44; // percent of half-width outward
  const dotTravelX = p * 42; // vw toward corners
  const dotTravelY = p * 38; // vh toward corners

  return (
    <section id="top" ref={sectionRef} className="relative h-[240vh] w-full bg-[#0A0C0E]">
      <div className="sticky top-0 h-screen w-full overflow-hidden isolate">
        {/* 1. Full-bleed CXR Radiograph starting slightly overscaled */}
        <img
          src="/hero-lungs.jpg"
          alt="Chest X-Ray Radiograph"
          className="absolute inset-0 h-full w-full object-cover object-center opacity-85 contrast-125 grayscale"
          style={{ transform: `scale(${imgScale})` }}
        />

        {/* 2. Duotone wash blending Amber & Teal at mix-blend-mode overlay */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background: "linear-gradient(135deg, #2E6B72 0%, #E8913C 100%)",
            mixBlendMode: "overlay",
            opacity: duotoneOpacity,
          }}
        />

        {/* 3. Radial veil darkening the edges */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(circle at center, rgba(10,12,14,0.18) 0%, rgba(10,12,14,0.88) 78%)",
          }}
        />

        {/* 4. TWO solid panels meeting in the middle so hero begins CLOSED */}
        <div
          className="pointer-events-none absolute top-0 left-0 h-full w-[51%] bg-[#0A0C0E] hairline-all border-y-0 border-l-0"
          style={{ transform: `translateX(-${panelShift}%)` }}
        />
        <div
          className="pointer-events-none absolute top-0 right-0 h-full w-[51%] bg-[#0A0C0E] hairline-all border-y-0 border-r-0"
          style={{ transform: `translateX(${panelShift}%)` }}
        />

        {/* 5. Two small accent dots at center traveling to opposite corners */}
        <div
          className="pointer-events-none absolute top-1/2 left-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#2E6B72]"
          style={{ transform: `translate(calc(-50% - ${dotTravelX}vw), calc(-50% - ${dotTravelY}vh))` }}
        />
        <div
          className="pointer-events-none absolute top-1/2 left-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#E8913C]"
          style={{ transform: `translate(calc(-50% + ${dotTravelX}vw), calc(-50% + ${dotTravelY}vh))` }}
        />

        {/* 6. Split Wordmark growing while tracking tightens and halves separate */}
        <div className="relative z-10 flex h-full w-full items-center justify-center px-6">
          <h1
            className="font-display flex items-baseline whitespace-nowrap text-[clamp(38px,7.5vw,108px)] font-800 text-[#EDE7DC]"
            style={{
              transform: `scale(${titleScale})`,
              letterSpacing: `${titleTracking}em`,
            }}
          >
            <span
              className="inline-block"
              style={{ transform: `translateX(-${halfShift}%)` }}
            >
              Pneumon
            </span>
            <span
              className="inline-block"
              style={{ transform: `translateX(${halfShift}%)` }}
            >
              AI<span className="text-[#E8913C]">.</span>
            </span>
          </h1>
        </div>

        {/* Corner Metadata pinned to top & bottom edges */}
        <div className="pointer-events-none absolute top-[78px] left-5 right-5 z-20 flex justify-between sm:left-8 sm:right-8">
          <span className="label-caps text-[#9EA5A8]">AI-Assisted Pneumonia Screening</span>
          <span className="label-caps text-[#9EA5A8]">ResNet18 × Mamba</span>
        </div>

        <div className="absolute bottom-6 left-5 right-5 z-20 flex items-end justify-between sm:left-8 sm:right-8">
          <div>
            <p className="label-caps text-[#E8913C]">Hybrid CNN-Mamba</p>
            <p className="mt-1 text-xs text-[#9EA5A8]">For Chest X-ray Analysis • 224×224 Grayscale</p>
          </div>
          <a
            href="#screening"
            className="label-caps text-[#EDE7DC] transition-colors hover:text-[#E8913C]"
          >
            Scroll to Open ↓
          </a>
        </div>
      </div>
    </section>
  );
}
