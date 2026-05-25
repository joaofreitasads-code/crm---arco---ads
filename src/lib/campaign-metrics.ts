import type { Campaign } from "@/generated/prisma/client";
import { isLeadCampaignObjective } from "@/lib/meta-ads";

export type CampaignMetrics = {
  spend: number;
  revenue: number;
  impressions: number;
  clicks: number;
  reach: number;
  frequency: number;
  leads: number;
  vendas: number;
  conversions: number;
  conversionRate: number;
  ctr: number;
  cpc: number;
  cpm: number;
  cpl: number;
  cpa: number;
  cac: number;
  roas: number;
  roi: number;
  lucro: number;
  ticketMedio: number;
};

export function computeCampaignMetrics(
  campaign: Pick<
    Campaign,
    | "spend"
    | "revenue"
    | "impressions"
    | "clicks"
    | "reach"
    | "frequency"
    | "conversions"
    | "sitePurchases"
    | "objective"
    | "conversionRate"
    | "cpc"
    | "cpm"
  >,
  leads: number,
  vendasCrm: number,
  receitaLeads = 0
): CampaignMetrics {
  const spend = campaign.spend;
  const vendasMeta = isLeadCampaignObjective(campaign.objective)
    ? 0
    : (campaign.sitePurchases ?? campaign.conversions ?? 0);
  const vendas = Math.max(vendasMeta, vendasCrm);
  const revenue = Math.max(campaign.revenue, receitaLeads);
  const impressions = campaign.impressions;
  const clicks = campaign.clicks;

  const ctr = impressions > 0 ? clicks / impressions : 0;
  const cpc =
    campaign.cpc > 0 ? campaign.cpc : clicks > 0 ? spend / clicks : 0;
  const cpm =
    campaign.cpm > 0 ? campaign.cpm : impressions > 0 ? (spend / impressions) * 1000 : 0;
  const conversions = vendas;
  const conversionRate =
    leads > 0
      ? vendas / leads
      : clicks > 0 && vendasMeta > 0
        ? vendasMeta / clicks
        : campaign.conversionRate > 0
          ? campaign.conversionRate
          : 0;
  const cpl = leads > 0 ? spend / leads : 0;
  const cpa = vendas > 0 ? spend / vendas : 0;
  const cac = cpa;
  const roas = spend > 0 ? revenue / spend : 0;
  const roi = spend > 0 ? (revenue - spend) / spend : 0;
  const lucro = revenue - spend;
  const ticketMedio = vendas > 0 ? revenue / vendas : 0;

  return {
    spend,
    revenue,
    impressions,
    clicks,
    reach: campaign.reach,
    frequency: campaign.frequency,
    leads,
    vendas,
    conversions,
    conversionRate,
    ctr,
    cpc,
    cpm,
    cpl,
    cpa,
    cac,
    roas,
    roi,
    lucro,
    ticketMedio,
  };
}
