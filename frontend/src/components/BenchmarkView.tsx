"use client";

import { BenchmarkData } from "@/types/pneumonai";

export default function BenchmarkView({ benchmark }: { benchmark: BenchmarkData | null }) {
  if (!benchmark) return null;

  return (
    <section id="benchmark" className="bg-[#101317] py-24 hairline-b">
      <div className="mx-auto max-w-[1320px] px-5 sm:px-8">
        <div className="mb-12 flex flex-wrap items-end justify-between gap-4 pb-6 hairline-b">
          <div>
            <p className="label-caps text-[#2E6B72]">04 // Model Roster &amp; Study Metrics</p>
            <h2 className="font-display mt-2 text-3xl font-700 text-[#EDE7DC] sm:text-4xl">
              Evaluated Architectures
            </h2>
          </div>
          <p className="label-caps text-[#9EA5A8]">
            5,856 CXR Images • 5-Fold CV + 624 Test Set
          </p>
        </div>

        {/* Hairline-Ruled Model Roster */}
        <div className="mb-16 hairline-t">
          {benchmark.models.map((m) => (
            <div
              key={m.id}
              className="grid grid-cols-1 items-center gap-2 py-5 hairline-b sm:grid-cols-12"
            >
              <span
                className={`label-caps sm:col-span-3 ${
                  m.id === "hybrid_cnn_mamba" ? "text-[#E8913C]" : "text-[#2E6B72]"
                }`}
              >
                {m.role}
              </span>
              <span className="font-display text-xl font-700 text-[#EDE7DC] sm:col-span-6">
                {m.name}
              </span>
              <span className="label-caps text-[#9EA5A8] sm:col-span-3 sm:text-right">
                {m.test_recall !== null
                  ? `${m.test_recall.toFixed(0)}% Recall (${m.test_recall_fraction})`
                  : `${m.cv_mean_acc.toFixed(2)}% CV Acc`}
              </span>
            </div>
          ))}
        </div>

        {/* Benchmark Table collapsing to 2-column grid on narrow screens */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="hidden sm:table-header-group">
              <tr className="hairline-b text-[#6C7378]">
                <th className="label-caps py-3 pr-4">Model</th>
                <th className="label-caps py-3 pr-4">CV Mean Acc</th>
                <th className="label-caps py-3 pr-4">CV AUC-ROC</th>
                <th className="label-caps py-3 pr-4">Test Acc (n=624)</th>
                <th className="label-caps py-3 pr-4">Test Recall</th>
                <th className="label-caps py-3 pr-4">Specificity</th>
                <th className="label-caps py-3">CV / Fold</th>
              </tr>
            </thead>
            <tbody>
              {benchmark.models.map((m) => (
                <tr
                  key={m.id}
                  className="grid grid-cols-2 gap-2 py-4 hairline-b sm:table-row sm:py-0"
                >
                  <td className="font-display col-span-2 py-2 pr-4 text-base font-700 text-[#EDE7DC] sm:py-4">
                    {m.name}
                  </td>
                  <td className="py-1 pr-4 text-[#EDE7DC] sm:py-4">
                    <span className="label-caps block text-[#6C7378] sm:hidden">CV Acc</span>
                    {m.cv_mean_acc.toFixed(2)}%
                  </td>
                  <td className="py-1 pr-4 text-[#EDE7DC] sm:py-4">
                    <span className="label-caps block text-[#6C7378] sm:hidden">AUC-ROC</span>
                    {m.cv_auc_roc.toFixed(4)}
                  </td>
                  <td className="py-1 pr-4 text-[#EDE7DC] sm:py-4">
                    <span className="label-caps block text-[#6C7378] sm:hidden">Test Acc</span>
                    {m.test_acc.toFixed(2)}%
                  </td>
                  <td
                    className={`py-1 pr-4 sm:py-4 ${
                      m.test_recall !== null ? "font-semibold text-[#E8913C]" : "text-[#6C7378]"
                    }`}
                  >
                    <span className="label-caps block text-[#6C7378] sm:hidden">Recall</span>
                    {m.test_recall !== null ? `${m.test_recall.toFixed(2)}%` : "-"}
                  </td>
                  <td className="py-1 pr-4 text-[#9EA5A8] sm:py-4">
                    <span className="label-caps block text-[#6C7378] sm:hidden">Specificity</span>
                    {m.test_specificity !== null ? `${m.test_specificity.toFixed(2)}%` : "-"}
                  </td>
                  <td className="py-1 text-[#9EA5A8] sm:py-4">
                    <span className="label-caps block text-[#6C7378] sm:hidden">CV Time</span>
                    {m.cv_time_per_fold_s !== null ? `${m.cv_time_per_fold_s} s` : "-"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
