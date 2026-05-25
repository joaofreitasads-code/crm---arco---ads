import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { computeCampaignMetrics } from "@/lib/campaign-metrics";
import { leadStatusLabel } from "@/lib/lead-labels";
import { MetricGrid } from "@/components/metric-grid";
import { PageHero, SectionBlock } from "@/components/ui/page-hero";
import { formatCurrency, formatPercent } from "@/lib/utils";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, ImageIcon } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function CampanhaDetalhePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const campaign = await prisma.campaign.findUnique({
    where: { id },
    include: {
      creatives: { orderBy: { spend: "desc" } },
      leads: {
        orderBy: { createdAt: "desc" },
        take: 20,
        include: { creative: { select: { name: true } } },
      },
      _count: { select: { leads: true } },
    },
  });

  if (!campaign) notFound();

  const vendas = await prisma.lead.count({
    where: { campaignId: id, saleClosed: true },
  });
  const receitaLeads = await prisma.lead.aggregate({
    where: { campaignId: id, saleClosed: true },
    _sum: { saleValue: true },
  });

  const m = computeCampaignMetrics(
    campaign,
    campaign._count.leads,
    vendas,
    receitaLeads._sum.saleValue ?? 0
  );

  return (
    <div className="min-h-full">
      <PageHero
        eyebrow="Campanha"
        title={campaign.name}
        description={`Mesmo período do Gerenciador de Anúncios · ${campaign.creatives.length} anúncio(s) · ${campaign._count.leads} lead(s) no CRM`}
        aside={
          <Link
            href="/campanhas"
            className="inline-flex items-center gap-1.5 rounded-lg border border-arco/30 bg-arco/10 px-3 py-2 text-sm font-medium text-arco-light hover:bg-arco/20"
          >
            <ArrowLeft className="h-4 w-4" />
            Voltar
          </Link>
        }
      >
        <span
          className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
            campaign.status === "ACTIVE"
              ? "bg-emerald-500/20 text-emerald-300"
              : "bg-violet-500/15 text-violet-300"
          }`}
        >
          {campaign.status === "ACTIVE" ? "Campanha ativa" : campaign.status}
        </span>
      </PageHero>

      <div className="space-y-8 p-8">
        <SectionBlock
          title="Métricas completas"
          description="Investimento, retorno, engajamento (cliques, CTR) e leads — tudo que o Meta reportou para esta campanha."
        >
          <div className="rounded-2xl border border-arco/20 bg-arco-surface/60 p-6">
            <MetricGrid metrics={m} />
          </div>
        </SectionBlock>

        <SectionBlock
          title={`Anúncios desta campanha (${campaign.creatives.length})`}
          description="Cada bloco é um criativo: texto, gasto, cliques e retorno."
        >
          <div className="grid gap-4 lg:grid-cols-2">
            {campaign.creatives.map((cr) => (
              <article
                key={cr.id}
                className="flex gap-4 rounded-2xl border border-arco/15 bg-arco-surface/50 p-4"
              >
                {cr.thumbnailUrl ? (
                  <Image
                    src={cr.thumbnailUrl}
                    alt=""
                    width={100}
                    height={64}
                    className="h-16 w-24 shrink-0 rounded-lg object-cover ring-1 ring-arco/25"
                    unoptimized
                  />
                ) : (
                  <div className="flex h-16 w-24 shrink-0 items-center justify-center rounded-lg bg-arco/10">
                    <ImageIcon className="h-6 w-6 text-violet-400/40" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-white">{cr.name}</p>
                  {cr.hookText && (
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-violet-200/55">
                      {cr.hookText}
                    </p>
                  )}
                  <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-xs sm:grid-cols-3">
                    <MetricItem label="Gasto" value={formatCurrency(cr.spend)} />
                    <MetricItem label="CTR" value={formatPercent(cr.ctr)} />
                    <MetricItem label="CPC" value={formatCurrency(cr.cpc)} />
                    <MetricItem label="CPL" value={formatCurrency(cr.cpl)} />
                    <MetricItem label="ROAS" value={`${cr.roas.toFixed(2)}x`} highlight />
                  </dl>
                </div>
              </article>
            ))}
          </div>
        </SectionBlock>

        <SectionBlock
          title="Leads desta campanha"
          description="Pessoas que o CRM ligou a esta campanha (últimos 20)."
        >
          <div className="overflow-hidden rounded-2xl border border-arco/20">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-arco/15 bg-[#14082a]/60 text-[11px] font-semibold uppercase tracking-wide text-violet-300/55">
                  <th className="px-5 py-3">Nome</th>
                  <th className="px-5 py-3">Status no CRM</th>
                  <th className="px-5 py-3">Anúncio</th>
                  <th className="px-5 py-3">Venda</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-arco/10 bg-arco-surface/30">
                {campaign.leads.length === 0 ? (
                  <tr>
                    <td
                      colSpan={4}
                      className="px-5 py-8 text-center text-violet-200/50"
                    >
                      Nenhum lead vinculado a esta campanha ainda.
                    </td>
                  </tr>
                ) : (
                  campaign.leads.map((lead) => (
                    <tr key={lead.id} className="hover:bg-arco/5">
                      <td className="px-5 py-3.5 font-medium text-white">
                        {lead.name}
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="rounded-md bg-arco/15 px-2 py-0.5 text-xs text-violet-100">
                          {leadStatusLabel(lead.status)}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-violet-200/75">
                        {lead.creative?.name ?? "—"}
                      </td>
                      <td className="px-5 py-3.5 tabular-nums text-violet-100">
                        {lead.saleClosed && lead.saleValue
                          ? formatCurrency(lead.saleValue)
                          : "—"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-center">
            <Link
              href="/leads"
              className="text-sm font-medium text-arco-light hover:text-white"
            >
              Ver todos os leads →
            </Link>
          </p>
        </SectionBlock>
      </div>
    </div>
  );
}

function MetricItem({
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
      <dt className="text-violet-400/55">{label}</dt>
      <dd
        className={`mt-0.5 font-mono font-semibold tabular-nums ${
          highlight ? "text-arco-light" : "text-white"
        }`}
      >
        {value}
      </dd>
    </div>
  );
}
