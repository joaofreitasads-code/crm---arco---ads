import type { AccountMetrics, Campaign } from "@/generated/prisma/client";
import { isLeadCampaignObjective } from "@/lib/meta-ads";

type CampaignRow = Pick<
  Campaign,
  | "id"
  | "objective"
  | "spend"
  | "spendToday"
  | "spendYesterday"
  | "impressions"
  | "clicks"
  | "reach"
  | "frequency"
  | "revenue"
  | "conversions"
  | "sitePurchases"
>;

export type LeadStats = {
  total: number;
  last7d: number;
  prev7d: number;
  sales: number;
  revenue: number;
};

type AccountSnapshot = Pick<
  AccountMetrics,
  | "spendToday"
  | "spendYesterday"
  | "spendLast7d"
  | "impressions"
  | "clicks"
  | "reach"
  | "frequency"
  | "sitePurchases"
> | null;

/** Agrega métricas de campanhas ativas; totais globais vêm da conta Meta (sem duplicar alcance). */
export function aggregateFromActiveCampaigns(
  campaigns: CampaignRow[],
  account?: AccountSnapshot
) {
  const spendToday =
    account?.spendToday ?? campaigns.reduce((s, c) => s + c.spendToday, 0);
  const spendYesterday =
    account?.spendYesterday ??
    campaigns.reduce((s, c) => s + c.spendYesterday, 0);
  const spendLast7d =
    account?.spendLast7d ?? campaigns.reduce((s, c) => s + c.spend, 0);
  const impressions =
    account?.impressions ??
    campaigns.reduce((s, c) => s + c.impressions, 0);
  const clicks =
    account?.clicks ?? campaigns.reduce((s, c) => s + c.clicks, 0);
  const reach =
    account?.reach ?? campaigns.reduce((s, c) => s + c.reach, 0);
  const revenueMeta = campaigns.reduce((s, c) => s + c.revenue, 0);

  const sitePurchasesFromCampaigns = campaigns
    .filter((c) => !isLeadCampaignObjective(c.objective))
    .reduce((s, c) => s + c.sitePurchases, 0);
  const purchasesMeta =
    account?.sitePurchases && account.sitePurchases > 0
      ? account.sitePurchases
      : sitePurchasesFromCampaigns;

  const ctr = impressions > 0 ? clicks / impressions : 0;
  const cpc = clicks > 0 ? spendLast7d / clicks : 0;
  const cpm = impressions > 0 ? (spendLast7d / impressions) * 1000 : 0;
  const frequency =
    account?.frequency && account.frequency > 0
      ? account.frequency
      : weightedFrequency(campaigns);

  return {
    spendToday,
    spendYesterday,
    spendLast7d,
    impressions,
    clicks,
    reach,
    frequency,
    revenueMeta,
    purchasesMeta,
    ctr,
    cpc,
    cpm,
  };
}

function weightedFrequency(campaigns: CampaignRow[]): number {
  const totalImpressions = campaigns.reduce((s, c) => s + c.impressions, 0);
  if (totalImpressions === 0) {
    return campaigns.length > 0
      ? campaigns.reduce((s, c) => s + c.frequency, 0) / campaigns.length
      : 0;
  }
  return (
    campaigns.reduce((s, c) => s + c.frequency * c.impressions, 0) /
    totalImpressions
  );
}

export function buildGlobalKpis(
  agg: ReturnType<typeof aggregateFromActiveCampaigns>,
  leads: LeadStats
) {
  const investimento = agg.spendLast7d;
  const faturamento = Math.max(agg.revenueMeta, leads.revenue);
  const vendas = Math.max(agg.purchasesMeta, leads.sales);
  const lucro = faturamento - investimento;
  const margem = faturamento > 0 ? lucro / faturamento : 0;
  const roas = investimento > 0 ? faturamento / investimento : 0;
  const roi = investimento > 0 ? lucro / investimento : 0;
  const cpl = leads.total > 0 ? investimento / leads.total : 0;
  const cpa = vendas > 0 ? investimento / vendas : 0;
  const cac = cpa;
  const ticketMedio = vendas > 0 ? faturamento / vendas : 0;
  const taxaConversao =
    leads.total > 0
      ? vendas / leads.total
      : agg.clicks > 0 && agg.purchasesMeta > 0
        ? agg.purchasesMeta / agg.clicks
        : 0;

  return {
    investimento,
    faturamento,
    lucro,
    margem,
    roas,
    roi,
    cpl,
    cpa,
    cac,
    ticketMedio,
    taxaConversao,
    leadsTotal: leads.total,
    vendas,
    leadsLast7: leads.last7d,
    leadsPrev7: leads.prev7d,
  };
}
