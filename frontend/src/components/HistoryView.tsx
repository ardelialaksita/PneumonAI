"use client";

import { Trash2 } from "lucide-react";
import { HistoryItem } from "@/types/pneumonai";

interface HistoryViewProps {
  items: HistoryItem[];
  onDelete: (id: number) => void;
  onClearAll: () => void;
}

export default function HistoryView({ items, onDelete, onClearAll }: HistoryViewProps) {
  return (
    <section id="history" className="bg-[#0A0C0E] py-24 hairline-b">
      <div className="mx-auto max-w-[1320px] px-5 sm:px-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4 pb-6 hairline-b">
          <div>
            <p className="label-caps text-[#9EA5A8]">05 // PostgreSQL Screening Log</p>
            <h2 className="font-display mt-2 text-3xl font-700 text-[#EDE7DC] sm:text-4xl">
              Recent Analyses
            </h2>
          </div>

          {items.length > 0 && (
            <button
              type="button"
              onClick={onClearAll}
              className="label-caps inline-flex items-center gap-1.5 rounded-full border border-[#EDE7DC]/25 px-4 py-1.5 text-[#9EA5A8] transition-colors hover:border-[#E8913C] hover:text-[#E8913C]"
            >
              <Trash2 className="h-3 w-3" />
              Clear Log
            </button>
          )}
        </div>

        {items.length === 0 ? (
          <div className="py-12 text-center text-xs text-[#6C7378]">
            No screening records stored in PostgreSQL yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="hidden sm:table-header-group">
                <tr className="hairline-b text-[#6C7378]">
                  <th className="label-caps py-3 pr-4">File</th>
                  <th className="label-caps py-3 pr-4">Timestamp</th>
                  <th className="label-caps py-3 pr-4">Model</th>
                  <th className="label-caps py-3 pr-4">Prediction</th>
                  <th className="label-caps py-3 pr-4">Confidence</th>
                  <th className="label-caps py-3 pr-4">Latency</th>
                  <th className="label-caps py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr
                    key={item.id}
                    className="grid grid-cols-2 gap-2 py-4 hairline-b sm:table-row sm:py-0"
                  >
                    <td className="font-display col-span-2 py-1 pr-4 text-sm font-700 text-[#EDE7DC] sm:py-3.5">
                      {item.filename}
                    </td>
                    <td className="py-1 pr-4 text-[#6C7378] sm:py-3.5">
                      {new Date(item.created_at).toLocaleString("id-ID")}
                    </td>
                    <td className="py-1 pr-4 text-[#9EA5A8] sm:py-3.5">{item.model_name}</td>
                    <td
                      className={`label-caps py-1 pr-4 sm:py-3.5 ${
                        item.prediction_label === "Pneumonia"
                          ? "text-[#E8913C]"
                          : "text-[#2E6B72]"
                      }`}
                    >
                      ● {item.prediction_label}
                    </td>
                    <td className="py-1 pr-4 text-[#EDE7DC] sm:py-3.5">
                      {(item.confidence * 100).toFixed(2)}%
                    </td>
                    <td className="py-1 pr-4 text-[#6C7378] sm:py-3.5">
                      {item.inference_time_ms} ms
                    </td>
                    <td className="py-1 text-right sm:py-3.5">
                      <button
                        type="button"
                        onClick={() => onDelete(item.id)}
                        className="text-[#6C7378] transition-colors hover:text-[#E8913C]"
                        title="Delete record"
                      >
                        <Trash2 className="h-3.5 w-3.5 inline" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
