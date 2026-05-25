import { prisma } from "@/lib/db";
import { ACTIVE_CAMPAIGN_WHERE } from "@/lib/campaign-filters";

export type InsightCreativeRow = {
  id: string;
  name: string;
  campaignName: string;
  thumbnailUrl: string | null;
  hookText: string | null;
  cta: string | null;
  clicks: number;
  ctr: number;
  impressions: number;
  spend: number;
  metaLeads: number;
  crmLeads: number;
  vendas: number;
  clickToLead: number;
};

export type InsightCampaignRow = {
  id: string;
  name: string;
  clicks: number;
  ctr: number;
  conversions: number;
  conversionRate: number;
  crmLeads: number;
  vendas: number;
  spend: number;
};

export type ClickConversionInsights = {
  creativesByClicks: InsightCreativeRow[];
  creativesByCtr: InsightCreativeRow[];
  creativesByConversion: InsightCreativeRow[];
  campaignsByClicks: InsightCampaignRow[];
  campaignsByConversion: InsightCampaignRow[];
  totals: {
    clicks: number;
    impressions: number;
    metaLeads: number;
    crmLeads: number;
    vendas: number;
  };
};

function ctrFromRow(clicks: number, impressions: number, storedCtr: number): number {
  if (impressions > 0) return clicks / impressions;
  return storedCtr;
}

function mapCreative(
  c: {
    id: string;
    name: string;
    thumbnailUrl: string | null;
    hookText: string | null;
    cta: string | null;
    clicks: number;
    ctr: number;
    impressions: number;
    spend: number;
    leadsCount: number;
    campaign: { name: string };
  },
  crmLeads: number,
  vendas: number
): InsightCreativeRow {
  const clicks = c.clicks;
  const metaLeads = c.leadsCount;
  const conv = Math.max(metaLeads, crmLeads);
  return {
    id: c.id,
    name: c.name,
    campaignName: c.campaign.name,
    thumbnailUrl: c.thumbnailUrl,
    hookText: c.hookText,
    cta: c.cta,
    clicks,
    ctr: ctrFromRow(clicks, c.impressions, c.ctr),
    impressions: c.impressions,
    spend: c.spend,
    metaLeads,
    crmLeads,
    vendas,
    clickToLead: clicks > 0 ? conv / clicks : 0,
  };
}

const MIN_CLICKS_RANK = 5;
const MIN_IMPRESSIONS_CTR = 200;
const TOP = 12;

export async function buildClickConversionInsights(): Promise<ClickConversionInsights> {
  const [creatives, leadGroups, saleGroups, campaigns] = await Promise.all([
    prisma.creative.findMany({
      where: {
        campaign: ACTIVE_CAMPAIGN_WHERE,
        OR: [{ clicks: { gt: 0 } }, { leadsCount: { gt: 0 } }, { spend: { gte: 5 } }],
      },
      include: { campaign: { select: { name: true } } },
    }),
    prisma.lead.groupBy({
      by: ["creativeId"],
      where: {
        creativeId: { not: null },
        campaign: ACTIVE_CAMPAIGN_WHERE,
      },
      _count: { _all: true },
    }),
    prisma.lead.groupBy({
      by: ["creativeId"],
      where: {
        creativeId: { not: null },
        saleClosed: true,
        campaign: ACTIVE_CAMPAIGN_WHERE,
      },
      _count: { _all: true },
    }),
    prisma.campaign.findMany({
      where: ACTIVE_CAMPAIGN_WHERE,
      include: { _count: { select: { leads: true } } },
    }),
  ]);

  const crmLeadsMap = Object.fromEntries(
    leadGroups.map((g) => [g.creativeId!, g._count._all])
  );
  const vendasMap = Object.fromEntries(
    saleGroups.map((g) => [g.creativeId!, g._count._all])
  );

  const rows = creatives.map((c) =>
    mapCreative(c, crmLeadsMap[c.id] ?? 0, vendasMap[c.id] ?? 0)
  );

  const conversionScore = (r: InsightCreativeRow) =>
    r.vendas * 100 + r.crmLeads * 10 + r.metaLeads;

  const creativesByClicks = [...rows]
    .filter((r) => r.clicks >= MIN_CLICKS_RANK)
    .sort((a, b) => b.clicks - a.clicks)
    .slice(0, TOP);

  const creativesByCtr = [...rows]
    .filter(
      (r) =>
        r.impressions >= MIN_IMPRESSIONS_CTR && r.clicks >= MIN_CLICKS_RANK
    )
    .sort((a, b) => b.ctr - a.ctr)
    .slice(0, TOP);

  const creativesByConversion = [...rows]
    .filter((r) => r.metaLeads > 0 || r.crmLeads > 0 || r.vendas > 0)
    .sort((a, b) => {
      const d = conversionScore(b) - conversionScore(a);
      if (d !== 0) return d;
      return b.clickToLead - a.clickToLead;
    })
    .slice(0, TOP);

  const campaignRows: InsightCampaignRow[] = campaigns.map((c) => {
    const impressions = c.impressions;
    const clicks = c.clicks;
    return {
      id: c.id,
      name: c.name,
      clicks,
      ctr: ctrFromRow(clicks, impressions, clicks > 0 ? clicks / impressions : 0),
      conversions: c.conversions,
      conversionRate: c.conversionRate,
      crmLeads: c._count.leads,
      vendas: 0,
      spend: c.spend,
    };
  });

  const saleByCampaign = await prisma.lead.groupBy({
    by: ["campaignId"],
    where: { saleClosed: true, campaignId: { not: null } },
    _count: { _all: true },
  });
  const vendasCamp = Object.fromEntries(
    saleByCampaign.map((s) => [s.campaignId!, s._count._all])
  );
  for (const row of campaignRows) {
    const vendasCrm = vendasCamp[row.id] ?? 0;
    row.vendas = Math.max(row.conversions, vendasCrm);
  }

  const campConvScore = (r: InsightCampaignRow) =>
    r.vendas * 100 + r.crmLeads * 10 + r.conversions;

  const campaignsByClicks = [...campaignRows]
    .filter((r) => r.clicks >= MIN_CLICKS_RANK)
    .sort((a, b) => b.clicks - a.clicks)
    .slice(0, TOP);

  const campaignsByConversion = [...campaignRows]
    .filter((r) => r.conversions > 0 || r.crmLeads > 0 || r.vendas > 0)
    .sort((a, b) => campConvScore(b) - campConvScore(a))
    .slice(0, TOP);

  const totals = rows.reduce(
    (acc, r) => ({
      clicks: acc.clicks + r.clicks,
      impressions: acc.impressions + r.impressions,
      metaLeads: acc.metaLeads + r.metaLeads,
      crmLeads: acc.crmLeads + r.crmLeads,
      vendas: acc.vendas + r.vendas,
    }),
    { clicks: 0, impressions: 0, metaLeads: 0, crmLeads: 0, vendas: 0 }
  );

  return {
    creativesByClicks,
    creativesByCtr,
    creativesByConversion,
    campaignsByClicks,
    campaignsByConversion,
    totals,
  };
}
