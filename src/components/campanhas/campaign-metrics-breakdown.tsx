"use client";

import Link from "next/link";
import { formatCurrency, formatNumber, formatPercent } from "@/lib/utils";
import type { CampaignIndividualRow } from "@/lib/campaign-individual-metrics";
import { ArrowRight } from "lucide-react";

function MetricCell({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <div className="min-w-[7.5rem] shrink-0 rounded-lg border border-arco/12 bg-[#14082a]/50 px-3 py-2.5">
      <p className="text-[10px] font-medium uppercase tracking-wide text-violet-300/50">
        {label}
      </p>
      <p className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-white">
        {value}
      </p>
      {hint && (
        <p className="mt-0.5 text-[10px] text-violet-400/45">{hint}</p>
      )}
    </div>
  );
}

export function CampaignMetricsBreakdown({
  rows,
}: {
  rows: CampaignIndividualRow[];
}) {
  if (rows.length === 0) {
    return (
      <p className="rounded-xl border border-arco/20 bg-arco-surface/60 px-6 py-10 text-center text-sm text-violet-200/65">
        Nenhuma campanha ativa. Sincronize com o Meta Ads.
      </p>
    );
  }

  return (
    <div className="space-y-6">
      {rows.map((row) => (
        <article
          key={row.id}
          className="overflow-hidden rounded-2xl border border-arco/20 bg-arco-surface/80"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-arco/15 bg-gradient-to-r from-arco/10 to-transparent px-5 py-4">
            <div className="min-w-0">
              <Link
                href={`/campanhas/${row.id}`}
                className="text-lg font-semibold text-white hover:text-arco-light"
              >
                {row.name}
              </Link>
              <p className="mt-1 text-xs text-violet-300/55">
                {row.objective?.replace("OUTCOME_", "").replace(/_/g, " ") ??
                  "Campanha"}{" "}
                · Resultado: {row.resultadoLabel}
              </p>
            </div>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase ${
                row.status === "ACTIVE"
                  ? "bg-emerald-500/20 text-emerald-300"
                  : "bg-violet-500/15 text-violet-300"
              }`}
            >
              {row.status === "ACTIVE" ? "Ativa" : row.status}
            </span>
          </div>

          <div className="overflow-x-auto px-5 py-4">
            <div className="flex min-w-max gap-2 pb-1">
              <MetricCell
                label="Compras no site"
                value={formatNumber(row.comprasSite)}
                hint="Pixel / checkout"
              />
              <MetricCell
                label="Resultado"
                value={formatNumber(row.resultado)}
                hint={row.resultadoLabel}
              />
              <MetricCell
                label="Custo por resultado"
                value={
                  row.custoPorResultado > 0
                    ? formatCurrency(row.custoPorResultado)
                    : "—"
                }
                hint="Meta Ads"
              />
              <MetricCell
                label="Valor usado"
                value={formatCurrency(row.valorUsado)}
                hint="Valor usado no período"
              />
              <MetricCell
                label="Receita"
                value={formatCurrency(row.receita)}
              />
              <MetricCell
                label="ROAS"
                value={`${row.roas.toFixed(2)}x`}
              />
              <MetricCell label="CPM" value={formatCurrency(row.cpm)} />
              <MetricCell
                label="Cliques no link"
                value={formatNumber(row.linkClicks)}
              />
              <MetricCell
                label="CPC link"
                value={
                  row.linkCpc > 0 ? formatCurrency(row.linkCpc) : "—"
                }
              />
              <MetricCell label="CTR" value={formatPercent(row.ctr)} />
              <MetricCell
                label="Visualiz. página"
                value={formatNumber(row.pageViews)}
                hint="Landing page"
              />
              <MetricCell
                label="CPL Meta"
                value={row.cplMeta > 0 ? formatCurrency(row.cplMeta) : "—"}
                hint="Gasto ÷ leads Meta"
              />
              <MetricCell
                label="CPL CRM"
                value={row.cplCrm > 0 ? formatCurrency(row.cplCrm) : "—"}
                hint="Gasto ÷ leads CRM"
              />
              <MetricCell
                label="Alcance"
                value={formatNumber(row.alcance)}
              />
              <MetricCell
                label="Impressões"
                value={formatNumber(row.impressoes)}
              />
              <MetricCell
                label="Cliques (todos)"
                value={formatNumber(row.cliques)}
              />
              <MetricCell label="CPC" value={formatCurrency(row.cpc)} />
            </div>
          </div>

          <div className="border-t border-arco/10 px-5 py-3">
            <Link
              href={`/campanhas/${row.id}`}
              className="inline-flex items-center gap-1 text-sm font-medium text-arco-light hover:text-white"
            >
              Abrir campanha
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </article>
      ))}
    </div>
  );
}
