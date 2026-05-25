import { buildClickConversionInsights } from "@/lib/click-conversion-insights";
import {
  CreativeClicksRanking,
  CreativeConversionRanking,
  CampaignRanking,
} from "@/components/insights/insights-ranking";
import { MetaSyncButton } from "@/components/meta-sync-button";
import { formatNumber, formatPercent } from "@/lib/utils";
import { MousePointerClick, Target } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function InsightsPage() {
  const data = await buildClickConversionInsights();

  return (
    <div className="p-8">
      <header className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Cliques & conversão</h1>
          <p className="mt-1 text-violet-200/60">
            Onde as pessoas clicam mais e onde viram lead ou venda
          </p>
        </div>
        <MetaSyncButton />
      </header>

      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <SummaryCard
          icon={<MousePointerClick className="h-5 w-5 text-cyan-400" />}
          label="Cliques"
          value={formatNumber(data.totals.clicks)}
          hint={
            data.totals.impressions > 0
              ? `CTR geral ${formatPercent(data.totals.clicks / data.totals.impressions)}`
              : undefined
          }
        />
        <SummaryCard
          icon={<MousePointerClick className="h-5 w-5 text-violet-400" />}
          label="Impressões"
          value={formatNumber(data.totals.impressions)}
        />
        <SummaryCard
          icon={<Target className="h-5 w-5 text-arco-light" />}
          label="Leads Meta"
          value={formatNumber(data.totals.metaLeads)}
        />
        <SummaryCard
          icon={<Target className="h-5 w-5 text-emerald-400" />}
          label="Leads CRM"
          value={formatNumber(data.totals.crmLeads)}
        />
        <SummaryCard
          icon={<Target className="h-5 w-5 text-amber-400" />}
          label="Vendas CRM"
          value={formatNumber(data.totals.vendas)}
        />
      </div>

      <div className="mb-10 grid gap-6 xl:grid-cols-2">
        <CreativeClicksRanking
          title="Onde clicam mais"
          subtitle="Ranking por volume de cliques (mín. 5 cliques)"
          rows={data.creativesByClicks}
          metric="clicks"
        />
        <CreativeConversionRanking rows={data.creativesByConversion} />
      </div>

      <div className="mb-10">
        <CreativeClicksRanking
          title="Maior CTR (taxa de clique)"
          subtitle="Quem chama mais atenção no feed · mín. 200 impressões"
          rows={data.creativesByCtr}
          metric="ctr"
        />
      </div>

      <h2 className="mb-4 text-lg font-semibold text-white">Por campanha</h2>
      <div className="grid gap-6 lg:grid-cols-2">
        <CampaignRanking
          title="Campanhas com mais cliques"
          subtitle="Volume total de cliques"
          rows={data.campaignsByClicks}
          mode="clicks"
        />
        <CampaignRanking
          title="Campanhas que mais convertem"
          subtitle="Conversões Meta + leads e vendas no CRM"
          rows={data.campaignsByConversion}
          mode="conversion"
        />
      </div>

      <p className="mt-8 text-center text-xs text-violet-300/40">
        CTR = cliques ÷ impressões · Conversão usa leads do Meta, leads atribuídos no CRM e
        vendas fechadas · Atualize com &quot;Atualizar do Meta Ads&quot;
      </p>
    </div>
  );
}

function SummaryCard({
  icon,
  label,
  value,
  hint,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <div className="rounded-xl border border-arco/20 bg-arco-surface/80 px-4 py-3">
      <div className="flex items-center gap-2">{icon}</div>
      <p className="mt-2 text-xs text-violet-200/55">{label}</p>
      <p className="text-xl font-bold text-white">{value}</p>
      {hint && <p className="mt-0.5 text-[10px] text-violet-400/50">{hint}</p>}
    </div>
  );
}
