import Link from "next/link";
import { Megaphone, ArrowRight, TrendingUp } from "lucide-react";
import { MetricGrid } from "@/components/metric-grid";
import { formatCurrency, formatPercent, formatNumber } from "@/lib/utils";
import type { CampaignMetrics } from "@/lib/campaign-metrics";

type CreativePreview = {
  id: string;
  name: string;
  roas: number;
  ctr: number;
  spend: number;
};

export function CampaignListCard({
  id,
  name,
  status,
  metaCampaignId,
  objective,
  dailyBudget,
  creativeCount,
  metrics,
  topCreatives,
}: {
  id: string;
  name: string;
  status: string;
  metaCampaignId: string;
  objective: string | null;
  dailyBudget: number;
  creativeCount: number;
  metrics: CampaignMetrics;
  topCreatives: CreativePreview[];
}) {
  const roasGood = metrics.roas >= 2;
  const roasOk = metrics.roas >= 1;

  return (
    <article className="overflow-hidden rounded-2xl border border-arco/20 bg-arco-surface/80 shadow-sm shadow-black/20">
      <div className="border-b border-arco/15 bg-gradient-to-r from-arco/10 to-transparent px-6 py-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <Megaphone className="h-5 w-5 shrink-0 text-arco-light" />
              <Link
                href={`/campanhas/${id}`}
                className="text-lg font-semibold text-white hover:text-arco-light"
              >
                {name}
              </Link>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${
                  status === "ACTIVE"
                    ? "bg-emerald-500/20 text-emerald-300"
                    : "bg-violet-500/15 text-violet-300"
                }`}
              >
                {status === "ACTIVE" ? "Ativa" : status}
              </span>
            </div>
            <dl className="mt-3 grid gap-1 text-sm text-violet-200/65 sm:grid-cols-2">
              <div>
                <dt className="inline text-violet-400/70">Objetivo: </dt>
                <dd className="inline text-violet-100">
                  {objective?.replace("OUTCOME_", "").replace(/_/g, " ") ?? "—"}
                </dd>
              </div>
              <div>
                <dt className="inline text-violet-400/70">Orçamento/dia: </dt>
                <dd className="inline text-violet-100">
                  {formatCurrency(dailyBudget)}
                </dd>
              </div>
              <div>
                <dt className="inline text-violet-400/70">Anúncios: </dt>
                <dd className="inline text-violet-100">{creativeCount}</dd>
              </div>
              <div className="truncate">
                <dt className="inline text-violet-400/70">ID Meta: </dt>
                <dd className="inline font-mono text-xs text-violet-300/80">
                  {metaCampaignId}
                </dd>
              </div>
            </dl>
          </div>
          <div className="rounded-xl border border-arco/20 bg-[#14082a]/60 px-4 py-3 text-center">
            <p className="text-[11px] font-medium uppercase tracking-wide text-violet-300/55">
              Retorno (ROAS)
            </p>
            <p
              className={`mt-0.5 text-3xl font-bold tabular-nums ${
                roasGood
                  ? "text-emerald-400"
                  : roasOk
                    ? "text-amber-300"
                    : "text-red-300"
              }`}
            >
              {metrics.roas.toFixed(2)}x
            </p>
            <p className="mt-1 text-[10px] text-violet-300/45">
              Receita ÷ investimento
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-5 px-6 py-5">
        <div>
          <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-arco-light">
            <TrendingUp className="h-3.5 w-3.5" />
            Números da campanha (período do Gerenciador)
          </p>
          <MetricGrid metrics={metrics} compact />
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <HighlightMetric
            label="Investimento"
            value={formatCurrency(metrics.spend)}
            hint="Quanto você gastou"
          />
          <HighlightMetric
            label="Leads no CRM"
            value={formatNumber(metrics.leads)}
            hint="Pessoas atribuídas"
          />
          <HighlightMetric
            label="Alcance"
            value={formatNumber(metrics.reach)}
            hint="Pessoas únicas"
          />
          <HighlightMetric
            label="Custo por lead"
            value={formatCurrency(metrics.cpl)}
            hint="Gasto ÷ leads"
          />
        </div>

        {topCreatives.length > 0 && (
          <div className="rounded-xl border border-arco/15 bg-[#14082a]/40 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-violet-300/55">
              Principais anúncios (por gasto)
            </p>
            <ul className="mt-3 space-y-2">
              {topCreatives.map((cr) => (
                <li
                  key={cr.id}
                  className="flex items-center justify-between gap-3 text-sm"
                >
                  <span className="truncate font-medium text-violet-100">
                    {cr.name}
                  </span>
                  <span className="shrink-0 text-right text-xs tabular-nums">
                    <span className="text-arco-light">
                      ROAS {cr.roas.toFixed(1)}x
                    </span>
                    <span className="mx-1 text-violet-500">·</span>
                    <span className="text-violet-200/70">
                      CTR {formatPercent(cr.ctr)}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <Link
          href={`/campanhas/${id}`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-arco-light hover:text-white"
        >
          Ver campanha completa
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </article>
  );
}

function HighlightMetric({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint: string;
}) {
  return (
    <div className="rounded-lg border border-arco/12 bg-arco-surface-2/50 px-3 py-2.5">
      <p className="text-[11px] font-medium text-violet-300/55">{label}</p>
      <p className="mt-0.5 text-lg font-semibold tabular-nums text-white">
        {value}
      </p>
      <p className="text-[10px] text-violet-400/50">{hint}</p>
    </div>
  );
}
