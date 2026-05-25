import type { ReactNode } from "react";
import Image from "next/image";
import { formatCurrency, formatNumber, formatPercent } from "@/lib/utils";
import type { InsightCreativeRow, InsightCampaignRow } from "@/lib/click-conversion-insights";

function RankBadge({ rank }: { rank: number }) {
  const gold = rank === 1;
  const silver = rank === 2;
  const bronze = rank === 3;
  return (
    <span
      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
        gold
          ? "bg-amber-500/25 text-amber-300"
          : silver
            ? "bg-slate-400/20 text-slate-200"
            : bronze
              ? "bg-orange-700/25 text-orange-300"
              : "bg-arco/15 text-violet-200/80"
      }`}
    >
      {rank}
    </span>
  );
}

export function CreativeClicksRanking({
  title,
  subtitle,
  rows,
  metric,
}: {
  title: string;
  subtitle: string;
  rows: InsightCreativeRow[];
  metric: "clicks" | "ctr";
}) {
  return (
    <RankingSection title={title} subtitle={subtitle} empty={rows.length === 0}>
      <ul className="space-y-2">
        {rows.map((r, i) => (
          <li
            key={r.id}
            className="flex gap-3 rounded-lg border border-arco/15 bg-[#14082a]/60 p-3"
          >
            <RankBadge rank={i + 1} />
            <Thumb url={r.thumbnailUrl} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-white">{r.name}</p>
              <p className="truncate text-xs text-violet-300/55">{r.campaignName}</p>
              <div className="mt-2 flex flex-wrap gap-3 text-xs">
                <Metric
                  label={metric === "clicks" ? "Cliques" : "CTR"}
                  value={
                    metric === "clicks"
                      ? formatNumber(r.clicks)
                      : formatPercent(r.ctr)
                  }
                  highlight
                />
                <Metric label="Impressões" value={formatNumber(r.impressions)} />
                <Metric label="Gasto" value={formatCurrency(r.spend)} />
              </div>
            </div>
          </li>
        ))}
      </ul>
    </RankingSection>
  );
}

export function CreativeConversionRanking({
  rows,
}: {
  rows: InsightCreativeRow[];
}) {
  return (
    <RankingSection
      title="Anúncios que mais convertem"
      subtitle="Leads Meta · leads no CRM · vendas fechadas"
      empty={rows.length === 0}
    >
      <ul className="space-y-2">
        {rows.map((r, i) => (
          <li
            key={r.id}
            className="flex gap-3 rounded-lg border border-emerald-500/20 bg-emerald-950/20 p-3"
          >
            <RankBadge rank={i + 1} />
            <Thumb url={r.thumbnailUrl} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-white">{r.name}</p>
              <p className="truncate text-xs text-violet-300/55">{r.campaignName}</p>
              <div className="mt-2 flex flex-wrap gap-3 text-xs">
                <Metric
                  label="Leads Meta"
                  value={formatNumber(r.metaLeads)}
                  highlight
                />
                <Metric label="Leads CRM" value={formatNumber(r.crmLeads)} />
                <Metric label="Vendas" value={formatNumber(r.vendas)} />
                <Metric
                  label="Clique → lead"
                  value={formatPercent(r.clickToLead, 2)}
                />
              </div>
              {r.cta && (
                <p className="mt-1 truncate text-[11px] text-violet-200/50">
                  CTA: {r.cta}
                </p>
              )}
            </div>
          </li>
        ))}
      </ul>
    </RankingSection>
  );
}

export function CampaignRanking({
  title,
  subtitle,
  rows,
  mode,
}: {
  title: string;
  subtitle: string;
  rows: InsightCampaignRow[];
  mode: "clicks" | "conversion";
}) {
  return (
    <RankingSection title={title} subtitle={subtitle} empty={rows.length === 0}>
      <ul className="space-y-2">
        {rows.map((r, i) => (
          <li
            key={r.id}
            className="rounded-lg border border-arco/15 bg-arco-surface-2/50 px-4 py-3"
          >
            <div className="flex items-start gap-3">
              <RankBadge rank={i + 1} />
              <div className="min-w-0 flex-1">
                <p className="font-medium text-white">{r.name}</p>
                <div className="mt-2 flex flex-wrap gap-4 text-xs">
                  {mode === "clicks" ? (
                    <>
                      <Metric
                        label="Cliques"
                        value={formatNumber(r.clicks)}
                        highlight
                      />
                      <Metric label="CTR" value={formatPercent(r.ctr)} />
                    </>
                  ) : (
                    <>
                      <Metric
                        label="Conversões Meta"
                        value={formatNumber(r.conversions)}
                        highlight
                      />
                      <Metric label="Leads CRM" value={formatNumber(r.crmLeads)} />
                      <Metric label="Vendas" value={formatNumber(r.vendas)} />
                    </>
                  )}
                  <Metric label="Investido" value={formatCurrency(r.spend)} />
                </div>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </RankingSection>
  );
}

function RankingSection({
  title,
  subtitle,
  empty,
  children,
}: {
  title: string;
  subtitle: string;
  empty: boolean;
  children: ReactNode;
}) {
  return (
    <section className="rounded-xl border border-arco/20 bg-arco-surface/60 p-5">
      <h2 className="text-base font-semibold text-white">{title}</h2>
      <p className="mb-4 text-xs text-violet-200/55">{subtitle}</p>
      {empty ? (
        <p className="text-sm text-violet-300/50">
          Sem dados ainda. Sincronize o Meta Ads em Configurações.
        </p>
      ) : (
        children
      )}
    </section>
  );
}

function Thumb({ url }: { url: string | null }) {
  if (!url) {
    return (
      <div className="flex h-11 w-16 shrink-0 items-center justify-center rounded-md bg-arco/15 text-[10px] text-violet-300/40">
        AD
      </div>
    );
  }
  return (
    <Image
      src={url}
      alt=""
      width={64}
      height={44}
      className="h-11 w-16 shrink-0 rounded-md object-cover ring-1 ring-arco/25"
      unoptimized
    />
  );
}

function Metric({
  label,
  value,
  highlight,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <div>
      <span className="text-violet-400/60">{label} </span>
      <span
        className={`font-mono font-medium ${highlight ? "text-arco-light" : "text-violet-100"}`}
      >
        {value}
      </span>
    </div>
  );
}
