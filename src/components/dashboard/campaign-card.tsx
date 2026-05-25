import Link from "next/link";
import { formatCurrency, formatPercent, formatNumber } from "@/lib/utils";
import type { CampaignDashboardRow } from "@/lib/dashboard-data";

function Metric({
  label,
  value,
  good,
}: {
  label: string;
  value: string;
  good?: boolean | null;
}) {
  return (
    <div className="rounded-lg bg-arco-surface-2/80 px-2 py-2">
      <p className="text-xs font-medium text-violet-200/70">{label}</p>
      <p
        className={`text-sm font-semibold ${
          good === true
            ? "text-arco-light"
            : good === false
              ? "text-red-300"
              : "text-white"
        }`}
      >
        {value}
      </p>
    </div>
  );
}

export function CampaignDashboardCard({ row }: { row: CampaignDashboardRow }) {
  const m = row.metrics;
  const roasGood = m.roas >= 2;
  const cpaTarget = parseFloat(process.env.TARGET_CPA ?? "150");
  const cpaGood = m.cpa > 0 && m.cpa <= cpaTarget;
  const ctrGood = m.ctr >= 0.01;
  const cpmMax = parseFloat(process.env.MAX_CPM ?? "80");
  const cpmGood = m.cpm <= cpmMax;

  return (
    <article className="rounded-xl border border-arco/20 bg-arco-surface p-5">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Link
              href={`/campanhas/${row.id}`}
              className="text-lg font-semibold text-white hover:text-arco-light"
            >
              {row.name}
            </Link>
            <span
              className={`rounded-md px-2 py-0.5 text-xs font-semibold ${
                row.status === "ACTIVE"
                  ? "bg-arco/25 text-arco-light"
                  : "bg-violet-900/50 text-violet-300"
              }`}
            >
              {row.status}
            </span>
          </div>
          <p className="mt-1 text-sm text-violet-200/60">
            Objetivo: {row.objective ?? "—"}
          </p>
        </div>
        <div className="text-right">
          <p className="text-sm text-violet-200/70">ROAS</p>
          <p
            className={`text-2xl font-semibold ${roasGood ? "text-arco-light" : "text-red-300"}`}
          >
            {m.roas.toFixed(2)}x
          </p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-7">
        <Metric label="Gasto" value={formatCurrency(m.spend)} />
        <Metric label="Receita" value={formatCurrency(m.revenue)} />
        <Metric label="ROAS" value={`${m.roas.toFixed(2)}x`} good={roasGood} />
        <Metric label="CPA" value={formatCurrency(m.cpa)} good={cpaGood} />
        <Metric label="CPM" value={formatCurrency(m.cpm)} good={cpmGood} />
        <Metric label="CTR" value={formatPercent(m.ctr)} good={ctrGood} />
        <Metric label="CPC" value={formatCurrency(m.cpc)} />
        <Metric label="Conversões" value={formatNumber(m.conversions)} />
        <Metric label="Tx. conv." value={formatPercent(m.conversionRate)} />
        <Metric label="CPL" value={formatCurrency(m.cpl)} />
        <Metric label="Leads" value={formatNumber(m.leads)} />
      </div>

      <div className="mt-4 grid gap-2 border-t border-arco/15 pt-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <span className="text-violet-200/60">Melhor horário </span>
          <span className="text-arco-light">{row.bestHour ?? "—"}</span>
        </div>
        <div>
          <span className="text-violet-200/60">Idade </span>
          <span className="text-white">{row.ageTargeting ?? "—"}</span>
        </div>
        <div>
          <span className="text-violet-200/60">Público </span>
          <span className="text-white">{row.audienceSummary ?? "—"}</span>
        </div>
        <div>
          <span className="text-violet-200/60">Criativo vencedor </span>
          <span className="font-medium text-arco-light">
            {row.winningCreative ?? "—"}
          </span>
        </div>
      </div>
    </article>
  );
}
