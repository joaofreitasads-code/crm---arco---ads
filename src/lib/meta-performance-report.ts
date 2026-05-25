import { prisma } from "@/lib/db";
import { ACTIVE_CAMPAIGN_WHERE } from "@/lib/campaign-filters";
import { getMetaInsightsPeriodLabel } from "@/lib/meta-insights-config";
import {
  fetchMetaAds,
  fetchMetaCampaigns,
  getMetaConfig,
  isLeadCampaignObjective,
  parseInsight,
  resolveCampaignPrimaryConversions,
  type MetaConfig,
} from "@/lib/meta-ads";

export type PerformanceRankRow = {
  rank: number;
  id: string;
  name: string;
  campaignName?: string;
  objective?: string | null;
  spend: number;
  results: number;
  revenue: number;
  roas: number;
  ctr: number;
  cpm: number;
  costPerResult: number;
  score: number;
  metricLabel: string;
  metricValue: string;
};

export type MetaPerformanceReport = {
  source: "database" | "meta_live";
  periodLabel: string;
  generatedAt: string;
  topCampaigns: PerformanceRankRow[];
  topAds: PerformanceRankRow[];
  message?: string;
};

function formatMoney(n: number) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(n);
}

function campaignMetric(
  objective: string | null | undefined,
  results: number,
  roas: number,
  costPerResult: number
): { label: string; value: string } {
  if (isLeadCampaignObjective(objective)) {
    return {
      label: "Resultados",
      value:
        results > 0
          ? `${results} · ${costPerResult > 0 ? formatMoney(costPerResult) + "/resultado" : "—"}`
          : "0",
    };
  }
  return {
    label: "ROAS",
    value: roas > 0 ? `${roas.toFixed(2)}x` : "—",
  };
}

function scoreCampaign(
  objective: string | null | undefined,
  spend: number,
  results: number,
  roas: number,
  costPerResult: number
): number {
  if (spend < 1) return -1;
  if (isLeadCampaignObjective(objective)) {
    const cpr = costPerResult > 0 ? costPerResult : results > 0 ? spend / results : 9999;
    return results * 100 - cpr;
  }
  return roas * 100 + results * 10;
}

function scoreAd(
  objective: string | null | undefined,
  spend: number,
  results: number,
  roas: number,
  ctr: number
): number {
  if (spend < 1) return -1;
  if (isLeadCampaignObjective(objective)) {
    return results * 100 + ctr * 1000;
  }
  return roas * 100 + ctr * 500 + results * 5;
}

function toRankRows<T extends { id: string; name: string }>(
  items: Array<
    T & {
      campaignName?: string;
      objective?: string | null;
      spend: number;
      results: number;
      revenue: number;
      roas: number;
      ctr: number;
      cpm: number;
      costPerResult: number;
      score: number;
    }
  >,
  limit: number
): PerformanceRankRow[] {
  return items
    .filter((i) => i.score >= 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((item, idx) => {
      const metric = campaignMetric(
        item.objective,
        item.results,
        item.roas,
        item.costPerResult
      );
      return {
        rank: idx + 1,
        id: item.id,
        name: item.name,
        campaignName: item.campaignName,
        objective: item.objective,
        spend: item.spend,
        results: item.results,
        revenue: item.revenue,
        roas: item.roas,
        ctr: item.ctr,
        cpm: item.cpm,
        costPerResult: item.costPerResult,
        score: item.score,
        metricLabel: metric.label,
        metricValue: metric.value,
      };
    });
}

export async function buildPerformanceReportFromDb(): Promise<MetaPerformanceReport> {
  const [campaigns, creatives] = await Promise.all([
    prisma.campaign.findMany({
      where: ACTIVE_CAMPAIGN_WHERE,
      select: {
        id: true,
        name: true,
        objective: true,
        spend: true,
        revenue: true,
        conversions: true,
        sitePurchases: true,
        costPerResult: true,
        clicks: true,
        impressions: true,
        cpm: true,
      },
    }),
    prisma.creative.findMany({
      where: { campaign: ACTIVE_CAMPAIGN_WHERE, spend: { gte: 1 } },
      select: {
        id: true,
        name: true,
        spend: true,
        revenue: true,
        roas: true,
        ctr: true,
        cpm: true,
        leadsCount: true,
        campaign: { select: { name: true, objective: true } },
      },
      orderBy: { spend: "desc" },
      take: 80,
    }),
  ]);

  const campaignRows = campaigns.map((c) => {
    const results = isLeadCampaignObjective(c.objective)
      ? c.conversions
      : Math.max(c.sitePurchases, c.conversions);
    const roas = c.spend > 0 ? c.revenue / c.spend : 0;
    const ctr = c.impressions > 0 ? c.clicks / c.impressions : 0;
    return {
      id: c.id,
      name: c.name,
      objective: c.objective,
      spend: c.spend,
      results,
      revenue: c.revenue,
      roas,
      ctr,
      cpm: c.cpm,
      costPerResult: c.costPerResult,
      score: scoreCampaign(c.objective, c.spend, results, roas, c.costPerResult),
    };
  });

  const adRows = creatives.map((cr) => {
    const objective = cr.campaign.objective;
    const results = cr.leadsCount;
    return {
      id: cr.id,
      name: cr.name,
      campaignName: cr.campaign.name,
      objective,
      spend: cr.spend,
      results,
      revenue: cr.revenue,
      roas: cr.roas,
      ctr: cr.ctr,
      cpm: cr.cpm,
      costPerResult: results > 0 ? cr.spend / results : 0,
      score: scoreAd(objective, cr.spend, results, cr.roas, cr.ctr),
    };
  });

  return {
    source: "database",
    periodLabel: getMetaInsightsPeriodLabel(),
    generatedAt: new Date().toISOString(),
    topCampaigns: toRankRows(campaignRows, 5),
    topAds: toRankRows(adRows, 10),
    message:
      campaigns.length === 0
        ? "Sincronize o Meta Ads antes de gerar o relatório."
        : undefined,
  };
}

export async function fetchPerformanceReportLive(
  config: MetaConfig
): Promise<MetaPerformanceReport> {
  const { data: campaigns } = await fetchMetaCampaigns(config);

  const campaignRows = campaigns.map((c) => {
    const ins = parseInsight(c.insights);
    const results = resolveCampaignPrimaryConversions(c.objective, ins);
    const roas = ins.spend > 0 ? ins.revenue / ins.spend : 0;
    return {
      id: c.id,
      name: c.name,
      objective: c.objective,
      spend: ins.spend,
      results,
      revenue: ins.revenue,
      roas,
      ctr: ins.ctr,
      cpm: ins.cpm,
      costPerResult: ins.costPerResult,
      score: scoreCampaign(c.objective, ins.spend, results, roas, ins.costPerResult),
    };
  });

  const adRowsNested = await Promise.all(
    campaigns.map(async (c) => {
      try {
        const { data: ads } = await fetchMetaAds(config, c.id);
        return ads.map((ad) => {
          const ins = parseInsight(ad.insights);
          const results = resolveCampaignPrimaryConversions(c.objective, ins);
          const roas = ins.spend > 0 ? ins.revenue / ins.spend : 0;
          return {
            id: ad.id,
            name: ad.name,
            campaignName: c.name,
            objective: c.objective,
            spend: ins.spend,
            results,
            revenue: ins.revenue,
            roas,
            ctr: ins.ctr,
            cpm: ins.cpm,
            costPerResult: ins.costPerResult,
            score: scoreAd(c.objective, ins.spend, results, roas, ins.ctr),
          };
        });
      } catch {
        return [];
      }
    })
  );

  const adRows = adRowsNested.flat();

  return {
    source: "meta_live",
    periodLabel: getMetaInsightsPeriodLabel(),
    generatedAt: new Date().toISOString(),
    topCampaigns: toRankRows(campaignRows, 5),
    topAds: toRankRows(adRows, 10),
    message:
      campaigns.length === 0
        ? "Nenhuma campanha ativa encontrada na Meta."
        : undefined,
  };
}

export async function getMetaPerformanceReport(
  live: boolean
): Promise<MetaPerformanceReport> {
  if (!live) {
    return buildPerformanceReportFromDb();
  }

  const config = getMetaConfig();
  if (!config) {
    return {
      source: "meta_live",
      periodLabel: getMetaInsightsPeriodLabel(),
      generatedAt: new Date().toISOString(),
      topCampaigns: [],
      topAds: [],
      message: "Configure META_ACCESS_TOKEN e META_AD_ACCOUNT_ID no .env",
    };
  }

  try {
    return await fetchPerformanceReportLive(config);
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Erro ao buscar relatório na Meta";
    const fallback = await buildPerformanceReportFromDb();
    return {
      ...fallback,
      source: "database",
      message: `Meta indisponível (${msg}). Exibindo última sync do CRM.`,
    };
  }
}
