import { loadCampaignIndividualMetrics } from "@/lib/campaign-individual-metrics";
import { getMetaInsightsPeriodLabel } from "@/lib/meta-insights-config";
import { CampaignMetricsBreakdown } from "@/components/campanhas/campaign-metrics-breakdown";
import { MetaSyncButton } from "@/components/meta-sync-button";
import { PageHero, StatPill, SectionBlock } from "@/components/ui/page-hero";
import { LayoutList } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function MetricasCampanhasPage() {
  const periodLabel = getMetaInsightsPeriodLabel();
  const { rows, syncedAt } = await loadCampaignIndividualMetrics();

  const totalSpend = rows.reduce((s, r) => s + r.valorUsado, 0);
  const totalPurchases = rows.reduce((s, r) => s + r.comprasSite, 0);
  const totalReach = rows.reduce((s, r) => s + r.alcance, 0);

  return (
    <div className="min-h-full">
      <PageHero
        eyebrow="Meta Ads"
        title="Métricas por campanha"
        description={`Painel individual de cada campanha — espelho do Gerenciador (${periodLabel}): compras no site, resultado, custo por resultado, gasto, CPM, cliques no link, CPC, CTR, visualizações de página, CPL, alcance.`}
        aside={<MetaSyncButton />}
      >
        <div className="flex flex-wrap gap-3">
          <StatPill label="Campanhas" value={rows.length} />
          <StatPill
            label="Gasto total"
            value={new Intl.NumberFormat("pt-BR", {
              style: "currency",
              currency: "BRL",
            }).format(totalSpend)}
          />
          <StatPill label="Compras (site)" value={totalPurchases} />
          <StatPill
            label="Alcance total"
            value={new Intl.NumberFormat("pt-BR").format(totalReach)}
          />
          {syncedAt && (
            <StatPill
              label="Última sync"
              value={syncedAt.toLocaleString("pt-BR", {
                day: "2-digit",
                month: "short",
                hour: "2-digit",
                minute: "2-digit",
              })}
            />
          )}
        </div>
      </PageHero>

      <div className="space-y-6 p-8">
        <SectionBlock
          title="Resultados individuais"
          description="Role horizontalmente em cada card para ver todas as métricas. Os valores vêm do sync com o Gerenciador de Anúncios."
        >
          <div className="mb-4 flex items-start gap-2 rounded-xl border border-arco/15 bg-[#14082a]/30 px-4 py-3 text-sm text-violet-200/60">
            <LayoutList className="mt-0.5 h-4 w-4 shrink-0 text-arco-light" />
            <p>
              <strong className="text-violet-100">Compras no site</strong> = eventos
              de compra do pixel. <strong className="text-violet-100">Resultado</strong>{" "}
              segue o objetivo da campanha (compras, leads ou cliques).{" "}
              <strong className="text-violet-100">Custo por resultado</strong> é o
              custo reportado pelo Meta para esse resultado principal.
            </p>
          </div>
          <CampaignMetricsBreakdown rows={rows} />
        </SectionBlock>
      </div>
    </div>
  );
}
