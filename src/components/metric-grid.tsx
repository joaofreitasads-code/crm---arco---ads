import { formatCurrency, formatNumber, formatPercent } from "@/lib/utils";
import type { CampaignMetrics } from "@/lib/campaign-metrics";

const METRIC_LABELS: Array<{
  key: keyof CampaignMetrics;
  label: string;
  format: (v: number) => string;
}> = [
  { key: "spend", label: "Investimento", format: formatCurrency },
  { key: "revenue", label: "Receita", format: formatCurrency },
  { key: "roas", label: "ROAS", format: (v) => `${v.toFixed(2)}x` },
  { key: "roi", label: "ROI", format: (v) => formatPercent(v) },
  { key: "ctr", label: "CTR", format: (v) => formatPercent(v) },
  { key: "cpc", label: "CPC", format: formatCurrency },
  { key: "cpm", label: "CPM", format: formatCurrency },
  { key: "cpl", label: "CPL", format: formatCurrency },
  { key: "cpa", label: "CPA", format: formatCurrency },
  { key: "cac", label: "CAC", format: formatCurrency },
  { key: "impressions", label: "Impressões", format: formatNumber },
  { key: "clicks", label: "Cliques", format: formatNumber },
  { key: "reach", label: "Alcance", format: formatNumber },
  { key: "leads", label: "Leads", format: formatNumber },
  { key: "vendas", label: "Vendas", format: formatNumber },
];

export function MetricGrid({
  metrics,
  compact,
}: {
  metrics: CampaignMetrics;
  compact?: boolean;
}) {
  return (
    <div
      className={
        compact
          ? "grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-6"
          : "grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8"
      }
    >
      {METRIC_LABELS.map(({ key, label, format }) => (
        <div
          key={key}
          className="rounded-lg border border-arco/15 bg-theme-elevated px-3 py-2.5"
        >
          <p className="text-[10px] font-medium uppercase tracking-wide text-theme-subtle">
            {label}
          </p>
          <p className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-theme-heading">
            {format(metrics[key] as number)}
          </p>
        </div>
      ))}
    </div>
  );
}
