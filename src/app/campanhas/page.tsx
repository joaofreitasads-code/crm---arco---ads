import { prisma } from "@/lib/db";
import { ACTIVE_CAMPAIGN_WHERE } from "@/lib/campaign-filters";
import { computeCampaignMetrics } from "@/lib/campaign-metrics";
import { CampaignListCard } from "@/components/campanhas/campaign-list-card";
import { MetaSyncButton } from "@/components/meta-sync-button";
import { PageHero, StatPill, SectionBlock } from "@/components/ui/page-hero";
import { Megaphone } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function CampanhasPage() {
  const [campaigns, salesByCampaign] = await Promise.all([
    prisma.campaign.findMany({
      where: ACTIVE_CAMPAIGN_WHERE,
      include: {
        _count: { select: { leads: true, creatives: true } },
        creatives: { take: 3, orderBy: { spend: "desc" } },
      },
      orderBy: { updatedAt: "desc" },
    }),
    prisma.lead.groupBy({
      by: ["campaignId"],
      where: { saleClosed: true, campaignId: { not: null } },
      _count: true,
      _sum: { saleValue: true },
    }),
  ]);

  const salesMap = Object.fromEntries(
    salesByCampaign.map((s) => [
      s.campaignId!,
      { vendas: s._count, receita: s._sum.saleValue ?? 0 },
    ])
  );

  const lastSync = campaigns[0]?.updatedAt;
  const totalSpend = campaigns.reduce((s, c) => s + c.spend, 0);
  const totalLeads = campaigns.reduce((s, c) => s + c._count.leads, 0);

  return (
    <div className="min-h-full">
      <PageHero
        eyebrow="Meta Ads"
        title="Campanhas"
        description="Cada card é uma campanha ativa no Gerenciador de Anúncios — mesmos números e período (compras no site, gasto, cliques, alcance, ROAS)."
        aside={<MetaSyncButton />}
      >
        <div className="flex flex-wrap gap-3">
          <StatPill label="Campanhas ativas" value={campaigns.length} />
          <StatPill
            label="Investimento total"
            value={new Intl.NumberFormat("pt-BR", {
              style: "currency",
              currency: "BRL",
            }).format(totalSpend)}
            hint="Soma das campanhas"
          />
          <StatPill
            label="Leads no CRM"
            value={totalLeads}
            hint="Atribuídos às campanhas"
          />
          {lastSync && (
            <StatPill
              label="Última sync"
              value={lastSync.toLocaleString("pt-BR", {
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
          title="O que significa cada número"
          description="ROAS = quanto voltou em receita para cada R$ 1 gasto (acima de 2x costuma ser bom). CPL = quanto você pagou por cada lead. CTR = % de pessoas que clicaram no anúncio."
        >
          <div className="rounded-xl border border-arco/15 bg-[#14082a]/30 px-4 py-3 text-sm leading-relaxed text-violet-200/60">
            Clique no nome da campanha para ver todos os anúncios, criativos e leads
            vinculados. Use o botão de sincronizar no topo para atualizar os dados do
            Meta.
          </div>
        </SectionBlock>

        {campaigns.length === 0 ? (
          <div className="rounded-2xl border border-arco/20 bg-arco-surface/60 px-8 py-14 text-center">
            <Megaphone className="mx-auto h-12 w-12 text-violet-400/40" />
            <p className="mt-4 text-lg font-semibold text-white">
              Nenhuma campanha ativa
            </p>
            <p className="mx-auto mt-3 max-w-md text-sm text-violet-200/65">
              Configure o token Meta em Configurações e clique em Atualizar do Meta
              Ads.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {campaigns.map((c) => {
              const sales = salesMap[c.id] ?? { vendas: 0, receita: 0 };
              const m = computeCampaignMetrics(
                c,
                c._count.leads,
                sales.vendas,
                sales.receita
              );

              return (
                <CampaignListCard
                  key={c.id}
                  id={c.id}
                  name={c.name}
                  status={c.status}
                  metaCampaignId={c.metaCampaignId}
                  objective={c.objective}
                  dailyBudget={c.dailyBudget}
                  creativeCount={c._count.creatives}
                  metrics={m}
                  topCreatives={c.creatives.map((cr) => ({
                    id: cr.id,
                    name: cr.name,
                    roas: cr.roas,
                    ctr: cr.ctr,
                    spend: cr.spend,
                  }))}
                />
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
