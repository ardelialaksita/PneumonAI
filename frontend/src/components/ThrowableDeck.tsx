"use client";

import { useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { SampleItem } from "@/types/pneumonai";

interface ThrowableDeckProps {
  samples: SampleItem[];
  onLoadSample: (sample: SampleItem) => void;
}

export default function ThrowableDeck({ samples, onLoadSample }: ThrowableDeckProps) {
  const [index, setIndex] = useState(0);
  const [dragX, setDragX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [throwingDir, setThrowingDir] = useState<number>(0);
  const startXRef = useRef(0);
  const deckRef = useRef<HTMLDivElement>(null);

  const cards = samples.length > 0 ? samples : [];
  const total = cards.length;

  const advance = (dir: number) => {
    if (total === 0) return;
    setThrowingDir(dir);
    setTimeout(() => {
      setIndex((prev) => (prev + 1) % total);
      setThrowingDir(0);
      setDragX(0);
    }, 240);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (total === 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    startXRef.current = e.clientX;
    setIsDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    setDragX(e.clientX - startXRef.current);
  };

  const handlePointerUp = () => {
    if (!isDragging) return;
    setIsDragging(false);
    const width = deckRef.current?.offsetWidth || 320;
    if (Math.abs(dragX) > width * 0.1) {
      advance(dragX > 0 ? 1 : -1);
    } else {
      setDragX(0);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      advance(1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      advance(-1);
    }
  };

  const topCard = total > 0 ? cards[index % total] : null;

  return (
    <section id="deck" className="bg-[#0A0C0E] py-24 hairline-b">
      <div className="mx-auto grid max-w-[1320px] items-center gap-12 px-5 sm:px-8 lg:grid-cols-12">
        {/* Left Column: Headline, Lede, Two Buttons */}
        <div className="space-y-6 lg:col-span-6">
          <p className="label-caps text-[#E8913C]">03 // Held-Out Test Set Deck</p>
          <h2 className="font-display text-3xl font-700 leading-tight text-[#EDE7DC] sm:text-5xl">
            Inspect physical radiograph sleeves.
          </h2>
          <p className="max-w-md text-sm leading-relaxed text-[#9EA5A8]">
            Flip through real 224×224 grayscale Chest X-Ray samples reserved from the 624-image
            independent test partition. Drag, flick, or use arrow keys to cycle cases - then load
            any sleeve directly into the screening engine.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            {topCard && (
              <button
                type="button"
                onClick={() => {
                  onLoadSample(topCard);
                  document.getElementById("screening")?.scrollIntoView({ behavior: "smooth" });
                }}
                className="label-caps inline-flex items-center gap-2 rounded-full border border-[#E8913C] px-5 py-2.5 text-[#E8913C] transition-colors hover:bg-[#E8913C] hover:text-[#0A0C0E]"
              >
                <span>Load {topCard.filename}</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={() => advance(1)}
              className="label-caps inline-flex items-center gap-2 rounded-full border border-[#EDE7DC]/25 px-5 py-2.5 text-[#EDE7DC] transition-colors hover:border-[#EDE7DC]"
            >
              <span>Next Sleeve</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Right Column: Throwable Square Card Deck */}
        <div className="flex flex-col items-center lg:col-span-6">
          <div
            ref={deckRef}
            tabIndex={0}
            onKeyDown={handleKeyDown}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            style={{ touchAction: "pan-y" }}
            className="relative h-[320px] w-[320px] cursor-grab select-none outline-none active:cursor-grabbing sm:h-[360px] sm:w-[360px]"
          >
            {cards.map((_, offset) => {
              if (offset > 3) return null;
              const cardIndex = (index + offset) % total;
              const card = cards[cardIndex];
              const isTop = offset === 0;

              let transform = `translate(${offset * 10}px, ${-offset * 8}px) scale(${
                1 - offset * 0.045
              }) rotate(${offset * 2.4}deg)`;

              if (isTop && throwingDir !== 0) {
                transform = `translate(${throwingDir * 400}px, -28px) scale(0.95) rotate(${
                  throwingDir * 18
                }deg)`;
              } else if (isTop && (isDragging || dragX !== 0)) {
                transform = `translate(${dragX}px, ${-Math.abs(dragX) * 0.04}px) scale(1.02) rotate(${
                  dragX * 0.05
                }deg)`;
              }

              return (
                <div
                  key={`${card.id}-${offset}`}
                  style={{
                    zIndex: 10 - offset,
                    transform,
                    transition: isTop && isDragging ? "none" : "transform 0.28s cubic-bezier(0.22, 1, 0.36, 1)",
                    boxShadow: "0 18px 40px rgba(0, 0, 0, 0.65)",
                  }}
                  className="absolute inset-0 flex flex-col justify-between overflow-hidden rounded-xl border border-[#EDE7DC]/20 bg-[#101317] p-4"
                >
                  <div className="flex items-center justify-between">
                    <span className="label-caps text-[#9EA5A8]">
                      CASE 0{cardIndex + 1}
                    </span>
                    <span
                      className={`label-caps ${
                        card.ground_truth === "Pneumonia" ? "text-[#E8913C]" : "text-[#2E6B72]"
                      }`}
                    >
                      ● {card.ground_truth}
                    </span>
                  </div>

                  <div className="my-2 flex-1 overflow-hidden rounded-lg border border-[#EDE7DC]/10 bg-[#0A0C0E]">
                    <img
                      src={card.url}
                      alt={card.filename}
                      draggable={false}
                      className="h-full w-full object-contain"
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="font-display text-sm font-700 text-[#EDE7DC]">
                      {card.filename}
                    </span>
                    <span className="label-caps text-[#6C7378]">224×224</span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Hint line and progress dots */}
          <div className="mt-6 flex flex-col items-center gap-3">
            <div className="flex items-center gap-2">
              {cards.map((c, idx) => (
                <button
                  key={c.id}
                  type="button"
                  aria-label={`Select card ${idx + 1}`}
                  onClick={() => setIndex(idx)}
                  className={`h-1.5 rounded-full transition-all ${
                    idx === index % total ? "w-5 bg-[#E8913C]" : "w-1.5 bg-[#6C7378]"
                  }`}
                />
              ))}
            </div>
            <p className="label-caps flex items-center gap-2 text-[#6C7378]">
              <ArrowLeft className="h-3 w-3" /> Drag or Arrow Keys <ArrowRight className="h-3 w-3" />
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
