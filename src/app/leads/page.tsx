import { prisma } from "@/lib/db";
import { ACTIVE_CAMPAIGN_WHERE } from "@/lib/campaign-filters";
import { CRM_LEAD_WHERE } from "@/lib/lead-filters";
import { getLeadAttribution } from "@/lib/lead-attribution";
import { countPendingMetricLeads } from "@/lib/meta-leads";
import { getRespondiLeadsStats } from "@/lib/respondi";
import { LeadsToolbar } from "@/components/leads/leads-toolbar";
import { LeadsFiltersBar } from "@/components/leads/leads-filters-bar";
import { LeadsList } from "@/components/leads/leads-list";
import { PageHero, StatPill } from "@/components/ui/page-hero";
import { Users } from "lucide-react";
import { Suspense } from "react";
import type { Prisma } from "@/generated/prisma/client";
import { headers } from "next/headers";

export const dynamic = "force-dynamic";

type PageProps = {
  searchParams: Promise<{ campanha?: string; origem?: string }>;
};

export default async function LeadsPage({ searchParams }: PageProps) {
  const { campanha, origem } = await searchParams;

  const where: Prisma.LeadWhereInput = { ...CRM_LEAD_WHERE };
  if (campanha) where.campaignId = campanha;
  if (origem) where.source = origem;

  const [leads, campaigns, pendingMetricLeads, respondiStats, account] = await Promise.all([
    prisma.lead.findMany({
      where,
      include: {
        campaign: {
          select: { id: true, name: true, status: true, metaCampaignId: true },
        },
        creative: {
          select: {
            id: true,
            name: true,
            metaAdId: true,
            thumbnailUrl: true,
            adSet: { select: { name: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.campaign.findMany({
      where: ACTIVE_CAMPAIGN_WHERE,
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
    countPendingMetricLeads(),
    getRespondiLeadsStats(),
    prisma.accountMetrics.findUnique({ where: { id: "main" } }),
  ]);

  const respondiLeads = leads.filter((l) => l.source === "respondi");
  const displayLeads = origem === "respondi" ? respondiLeads : leads;

  const tracked = displayLeads.filter((l) => getLeadAttribution(l).isFullyTracked).length;
  const withPhone = displayLeads.filter((l) => l.phone?.trim()).length;
  const withAd = displayLeads.filter(
    (l) => l.creativeId || l.creative?.name || l.metaAdId
  ).length;

  const hdrs = await headers();
  const host = hdrs.get("x-forwarded-host") ?? hdrs.get("host") ?? "localhost:3000";
  const proto = hdrs.get("x-forwarded-proto") ?? "http";
  const webhookUrl = `${proto}://${host}/api/webhooks/respondi`;

  const filterOptions = campaigns.map((c) => ({ id: c.id, name: c.name }));

  return (
    <div className="min-h-full">
      <PageHero
        eyebrow="Captação · RespondiConversion"
        title="Leads"
        description="Pessoas que responderam o formulário Respondi (e outras origens). Nome, telefone, e-mail, UTMs, campanha, anúncio e todas as respostas do formulário."
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <StatPill
            label="Respondi no CRM"
            value={respondiStats.total}
            hint="Com dados do formulário"
          />
          <StatPill
            label="Meta (RespondiConversion)"
            value={respondiStats.metaRespondiCount}
            hint="Gerenciador de Anúncios"
          />
          <StatPill
            label="Com telefone"
            value={withPhone}
            hint="Nesta lista"
          />
          <StatPill
            label="Com e-mail"
            value={displayLeads.filter((l) => l.email?.trim()).length}
            hint="Nesta lista"
          />
          <StatPill
            label="Anúncio identificado"
            value={withAd}
            hint="Campanha + criativo"
          />
        </div>
      </PageHero>

      <div className="space-y-5 p-6 lg:p-8">
        <LeadsToolbar
          pendingMetricLeads={pendingMetricLeads}
          syncNote={account?.leadsSyncNote ?? null}
          respondiStats={respondiStats}
          webhookUrl={webhookUrl}
        />

        {displayLeads.length > 0 && (
          <Suspense fallback={null}>
            <LeadsFiltersBar campaigns={filterOptions} />
          </Suspense>
        )}

        {displayLeads.length === 0 ? (
          <div className="rounded-2xl border border-arco/20 bg-arco-surface/60 px-8 py-14 text-center">
            <Users className="mx-auto h-12 w-12 text-violet-400/40" />
            <p className="mt-4 text-lg font-semibold text-white">
              {origem === "respondi"
                ? "Nenhuma resposta Respondi no CRM ainda"
                : campanha || origem
                  ? "Nenhum lead com esses filtros"
                  : "Importe as respostas do formulário"}
            </p>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-violet-200/65">
              {origem === "respondi" ? (
                <>
                  Configure o webhook Respondi com a URL acima ou importe um arquivo JSON com o
                  histórico exportado do Respondi. Novas respostas entram automaticamente.
                </>
              ) : campanha || origem ? (
                <>Use &quot;Limpar&quot; nos filtros para ver todos.</>
              ) : (
                <>
                  O Meta mostra {respondiStats.metaRespondiCount} RespondiConversion — conecte o
                  webhook para trazer nome, telefone e todas as perguntas/respostas de cada pessoa.
                </>
              )}
            </p>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-violet-300/50">
              <p>
                {origem === "respondi"
                  ? "Lista: respostas ao formulário Respondi"
                  : "Todas as origens"}
                · expanda a linha para ver o formulário completo
              </p>
              <p>{displayLeads.length} registro(s) · mais recente primeiro</p>
            </div>
            <LeadsList leads={displayLeads} showFormAnswers />
          </>
        )}
      </div>
    </div>
  );
}
