"use client";

import { useState } from "react";
import { BarChart3, Loader2, Trophy } from "lucide-react";
import type { MetaPerformanceReport } from "@/lib/meta-performance-report";
import { formatCurrency, formatPercent } from "@/lib/utils";

function RankTable({
  title,
  rows,
  type,
}: {
  title: string;
  rows: MetaPerformanceReport["topCampaigns"];
  type: "campaign" | "ad";
}) {
  if (rows.length === 0) {
    return (
      <p className="text-sm text-violet-200/55">Nenhum dado para ranquear.</p>
    );
  }

  return (
    <div>
      <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-white">
        <Trophy className="h-4 w-4 text-arco-light" />
        {title}
      </h3>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[520px] text-left text-sm">
          <thead>
            <tr className="border-b border-arco/20 text-xs uppercase tracking-wide text-violet-300/60">
              <th className="pb-2 pr-3">#</th>
              <th className="pb-2 pr-3">{type === "ad" ? "Anúncio" : "Campanha"}</th>
              {type === "ad" && <th className="pb-2 pr-3">Campanha</th>}
              <th className="pb-2 pr-3">Gasto</th>
              <th className="pb-2 pr-3">Resultados</th>
              <th className="pb-2 pr-3">Destaque</th>
              <th className="pb-2">CTR</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr
                key={row.id}
                className="border-b border-arco/10 text-violet-100/90 last:border-0"
              >
                <td className="py-2.5 pr-3 font-semibold text-arco-light">
                  {row.rank}
                </td>
                <td className="max-w-[200px] truncate py-2.5 pr-3 font-medium text-white">
                  {row.name}
                </td>
                {type === "ad" && (
                  <td className="max-w-[160px] truncate py-2.5 pr-3 text-violet-200/70">
                    {row.campaignName ?? "—"}
                  </td>
                )}
                <td className="py-2.5 pr-3">{formatCurrency(row.spend)}</td>
                <td className="py-2.5 pr-3">{row.results}</td>
                <td className="py-2.5 pr-3">
                  <span className="text-arco-light">{row.metricValue}</span>
                  <span className="ml-1 text-xs text-violet-300/50">
                    {row.metricLabel}
                  </span>
                </td>
                <td className="py-2.5">{formatPercent(row.ctr)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function MetaPerformanceReportPanel() {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<MetaPerformanceReport | null>(null);

  async function loadReport() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/meta/performance-report?live=1", {
        method: "POST",
      });
      const data = await res.json();
      if (!data.ok) {
        setError(data.message ?? "Não foi possível gerar o relatório");
        return;
      }
      setReport(data.report);
      setOpen(true);
    } catch {
      setError("Falha de conexão ao gerar relatório");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col items-end gap-2">
      <button
        type="button"
        onClick={() => loadReport()}
        disabled={loading}
        className="inline-flex items-center gap-2 rounded-lg border border-arco/40 bg-[#1a0d35] px-4 py-2.5 text-sm font-semibold text-violet-100 hover:border-arco/60 hover:bg-arco/15 disabled:opacity-50"
      >
        {loading ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <BarChart3 className="h-4 w-4 text-arco-light" />
        )}
        Relatório Meta (ao vivo)
      </button>

      {error && (
        <p className="max-w-md text-right text-xs text-red-300">{error}</p>
      )}

      {open && report && (
        <div className="w-full max-w-4xl rounded-xl border border-arco/25 bg-arco-surface/95 p-5 shadow-xl backdrop-blur">
          <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-arco-light">
                Relatório de performance
              </p>
              <p className="mt-1 text-sm text-violet-200/70">
                Período: {report.periodLabel} ·{" "}
                {report.source === "meta_live"
                  ? "dados direto da Meta"
                  : "última sync do CRM"}
              </p>
              {report.message && (
                <p className="mt-1 text-xs text-amber-200/90">{report.message}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-sm text-violet-300/60 hover:text-white"
            >
              Fechar
            </button>
          </div>

          <div className="space-y-6">
            <RankTable
              title="Campanhas que mais performaram"
              rows={report.topCampaigns}
              type="campaign"
            />
            <RankTable
              title="Anúncios que mais performaram"
              rows={report.topAds}
              type="ad"
            />
          </div>
        </div>
      )}
    </div>
  );
}
