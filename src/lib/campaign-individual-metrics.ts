import { prisma } from "@/lib/db";
import { ACTIVE_CAMPAIGN_WHERE } from "@/lib/campaign-filters";
import { computeCampaignMetrics } from "@/lib/campaign-metrics";
import { isLeadCampaignObjective } from "@/lib/meta-ads";
import type { Campaign } from "@/generated/prisma/client";

export type CampaignIndividualRow = {
  id: string;
  name: string;
  objective: string | null;
  status: string;
  updatedAt: Date;
  /** Compras no site (pixel Meta) */
  comprasSite: number;
  /** Resultado principal da campanha (compras ou leads Meta) */
  resultado: number;
  resultadoLabel: string;
  custoPorResultado: number;
  valorUsado: number;
  receita: number;
  roas: number;
  cpm: number;
  linkClicks: number;
  linkCpc: number;
  ctr: number;
  pageViews: number;
  cplMeta: number;
  cplCrm: number;
  crmLeads: number;
  alcance: number;
  impressoes: number;
  cliques: number;
  cpc: number;
};

function resultadoForCampaign(c: Campaign): { value: number; label: string } {
  if (isLeadCampaignObjective(c.objective)) {
    const respostas = c.conversions > 0 ? c.conversions : c.metaLeads;
    return {
      value: respostas,
      label: "Respostas ao formulário (Respondi)",
    };
  }
  if (c.conversions > 0) {
    return { value: c.conversions, label: "Compras no site" };
  }
  if (c.linkClicks > 0) {
    return { value: c.linkClicks, label: "Cliques no link" };
  }
  return { value: 0, label: "—" };
}

export async function loadCampaignIndividualMetrics(): Promise<{
  rows: CampaignIndividualRow[];
  syncedAt: Date | null;
}> {
  const campaigns = await prisma.campaign.findMany({
    where: ACTIVE_CAMPAIGN_WHERE,
    include: { _count: { select: { leads: true } } },
    orderBy: { spend: "desc" },
  });

  const salesByCampaign = await prisma.lead.groupBy({
    by: ["campaignId"],
    where: { saleClosed: true, campaignId: { not: null } },
    _count: true,
    _sum: { saleValue: true },
  });
  const salesMap = Object.fromEntries(
    salesByCampaign.map((s) => [
      s.campaignId!,
      { vendas: s._count, receita: s._sum.saleValue ?? 0 },
    ])
  );

  const rows: CampaignIndividualRow[] = campaigns.map((c) => {
    const sales = salesMap[c.id] ?? { vendas: 0, receita: 0 };
    const m = computeCampaignMetrics(
      c,
      c._count.leads,
      sales.vendas,
      sales.receita
    );
    const resultado = resultadoForCampaign(c);
    const custoPorResultado =
      c.costPerResult > 0
        ? c.costPerResult
        : resultado.value > 0
          ? c.spend / resultado.value
          : 0;
    const cplMeta = c.metaLeads > 0 ? c.spend / c.metaLeads : 0;
    const cplCrm = c._count.leads > 0 ? c.spend / c._count.leads : 0;

    return {
      id: c.id,
      name: c.name,
      objective: c.objective,
      status: c.status,
      updatedAt: c.updatedAt,
      comprasSite: c.sitePurchases,
      resultado: resultado.value,
      resultadoLabel: resultado.label,
      custoPorResultado,
      valorUsado: c.spend,
      receita: m.revenue,
      roas: m.roas,
      cpm: c.cpm > 0 ? c.cpm : m.cpm,
      linkClicks: c.linkClicks,
      linkCpc: c.linkCpc > 0 ? c.linkCpc : c.linkClicks > 0 ? c.spend / c.linkClicks : 0,
      ctr: m.ctr,
      pageViews: c.pageViews,
      cplMeta,
      cplCrm,
      crmLeads: c._count.leads,
      alcance: c.reach,
      impressoes: c.impressions,
      cliques: c.clicks,
      cpc: m.cpc,
    };
  });

  return {
    rows,
    syncedAt: campaigns[0]?.updatedAt ?? null,
  };
}
