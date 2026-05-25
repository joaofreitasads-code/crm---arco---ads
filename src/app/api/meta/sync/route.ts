import { NextResponse } from "next/server";
import { invalidateDashboardCache } from "@/lib/dashboard-cache";
import { tryAcquireMetaSync, releaseMetaSync } from "@/lib/meta-sync-guard";
import { prisma } from "@/lib/db";
import {
  fetchMetaCampaigns,
  fetchMetaAds,
  fetchMetaAdSets,
  fetchCampaignInsights,
  fetchActiveAccountInsights,
  getMetaConfig,
  isLeadCampaignObjective,
  parseInsight,
  resolveCampaignPrimaryConversions,
  summarizeTargeting,
} from "@/lib/meta-ads";
import { getMetaInsightsDatePreset } from "@/lib/meta-insights-config";
import {
  isActiveCampaignStatus,
  isRealMetaCampaignId,
} from "@/lib/campaign-filters";
import { syncMetaLeads, discoverPages } from "@/lib/meta-leads";
import { enrichCreativeLeadDestinations } from "@/lib/meta-ad-enrichment";
import { parsePageIdFromStoryId } from "@/lib/meta-ad-enrichment";
import { relinkOrphanLeads } from "@/lib/relink-leads";

export async function POST(request: Request) {
  const config = getMetaConfig();

  if (!config) {
    return NextResponse.json(
      {
        ok: false,
        message:
          "Configure META_ACCESS_TOKEN e META_AD_ACCOUNT_ID no arquivo .env",
      },
      { status: 400 }
    );
  }

  const force = new URL(request.url).searchParams.get("force") === "1";
  const guard = tryAcquireMetaSync(force);
  if (!guard.acquired) {
    return NextResponse.json({
      ok: true,
      skipped: true,
      message:
        guard.reason === "in_progress"
          ? "Sincronização já em andamento. Aguarde alguns segundos."
          : "Dados recentes. Use o botão Atualizar para forçar nova sync.",
    });
  }

  try {
    const accountId = config.adAccountId.startsWith("act_")
      ? config.adAccountId
      : `act_${config.adAccountId}`;

    let connection = await prisma.metaConnection.findUnique({
      where: { accountId },
    });

    if (!connection) {
      connection = await prisma.metaConnection.create({
        data: {
          accountId,
          accountName: "Meta Ads Account",
          accessToken: config.accessToken,
          isActive: true,
        },
      });
    }

    const { data: metaCampaignsRaw } = await fetchMetaCampaigns(config);
    const metaCampaigns = metaCampaignsRaw.filter((mc) =>
      isActiveCampaignStatus(mc.effective_status ?? mc.status)
    );

    let campaignsSynced = 0;
    let adsSynced = 0;
    const syncedMetaIds: string[] = [];

    for (const mc of metaCampaigns) {
      const ins = parseInsight(mc.insights);
      const [spendToday, spendYesterday] = await Promise.all([
        fetchCampaignInsights(config, mc.id, "today"),
        fetchCampaignInsights(config, mc.id, "yesterday"),
      ]);

      const { data: adsets } = await fetchMetaAdSets(config, mc.id);
      const firstTargeting = adsets[0]?.targeting as Record<string, unknown> | undefined;
      const { age, audience } = summarizeTargeting(firstTargeting);

      const primaryResults = resolveCampaignPrimaryConversions(mc.objective, ins);
      const conversionRate =
        ins.metaLeads > 0
          ? primaryResults / ins.metaLeads
          : ins.clicks > 0
            ? primaryResults / ins.clicks
            : 0;

      const campaign = await prisma.campaign.upsert({
        where: { metaCampaignId: mc.id },
        create: {
          metaCampaignId: mc.id,
          name: mc.name,
          status: "ACTIVE",
          objective: mc.objective,
          dailyBudget: mc.daily_budget
            ? parseFloat(mc.daily_budget) / 100
            : 0,
          spend: ins.spend,
          spendToday: spendToday.spend,
          spendYesterday: spendYesterday.spend,
          impressions: ins.impressions,
          clicks: ins.clicks,
          reach: ins.reach,
          frequency: ins.frequency,
          linkClicks: ins.linkClicks,
          pageViews: ins.pageViews,
          metaLeads: ins.metaLeads,
          costPerResult: ins.costPerResult,
          linkCpc: ins.linkCpc,
          revenue: ins.revenue,
          conversions: primaryResults,
          sitePurchases: ins.conversions,
          conversionRate,
          cpc: ins.cpc,
          cpm: ins.cpm,
          ageTargeting: age,
          audienceSummary: audience,
          metaConnectionId: connection.id,
        },
        update: {
          name: mc.name,
          status: "ACTIVE",
          objective: mc.objective,
          spend: ins.spend,
          spendToday: spendToday.spend,
          spendYesterday: spendYesterday.spend,
          impressions: ins.impressions,
          clicks: ins.clicks,
          reach: ins.reach,
          frequency: ins.frequency,
          linkClicks: ins.linkClicks,
          pageViews: ins.pageViews,
          metaLeads: ins.metaLeads,
          costPerResult: ins.costPerResult,
          linkCpc: ins.linkCpc,
          revenue: ins.revenue,
          conversions: primaryResults,
          sitePurchases: ins.conversions,
          conversionRate,
          cpc: ins.cpc,
          cpm: ins.cpm,
          ageTargeting: age,
          audienceSummary: audience,
          updatedAt: new Date(),
        },
      });
      campaignsSynced++;
      syncedMetaIds.push(mc.id);

      let topCreative: { name: string; roas: number } | null = null;

      try {
        const { data: ads } = await fetchMetaAds(config, mc.id);
        for (const ad of ads) {
          const adIns = parseInsight(ad.insights);
          const cpl = adIns.leads > 0 ? adIns.spend / adIns.leads : 0;
          const roas = adIns.spend > 0 ? adIns.revenue / adIns.spend : 0;

          if (!topCreative || roas > topCreative.roas) {
            topCreative = { name: ad.name, roas };
          }

          const storyId = ad.creative?.effective_object_story_id ?? null;
          const pageId = parsePageIdFromStoryId(storyId);

          await prisma.creative.upsert({
            where: { metaAdId: ad.id },
            create: {
              metaAdId: ad.id,
              name: ad.name,
              status: ad.status,
              thumbnailUrl: ad.creative?.thumbnail_url,
              hookText: ad.creative?.title ?? ad.creative?.body?.slice(0, 80),
              copyText: ad.creative?.body,
              copyType: ad.creative?.object_type ?? null,
              cta: ad.creative?.call_to_action_type,
              metaStoryId: storyId,
              metaPageId: pageId,
              spend: adIns.spend,
              impressions: adIns.impressions,
              clicks: adIns.clicks,
              ctr: adIns.ctr,
              cpc: adIns.cpc,
              cpl,
              frequency: adIns.frequency,
              roas,
              revenue: adIns.revenue,
              leadsCount: adIns.leads,
              campaignId: campaign.id,
            },
            update: {
              name: ad.name,
              status: ad.status,
              thumbnailUrl: ad.creative?.thumbnail_url,
              hookText: ad.creative?.title ?? ad.creative?.body?.slice(0, 80),
              copyText: ad.creative?.body,
              copyType: ad.creative?.object_type ?? null,
              cta: ad.creative?.call_to_action_type,
              metaStoryId: storyId,
              metaPageId: pageId,
              spend: adIns.spend,
              impressions: adIns.impressions,
              clicks: adIns.clicks,
              ctr: adIns.ctr,
              cpc: adIns.cpc,
              cpl,
              frequency: adIns.frequency,
              roas,
              revenue: adIns.revenue,
              leadsCount: adIns.leads,
              updatedAt: new Date(),
            },
          });
          adsSynced++;
        }
      } catch {
        /* sem anúncios */
      }

      if (topCreative) {
        await prisma.campaign.update({
          where: { id: campaign.id },
          data: { winningCreativeName: topCreative.name },
        });
      }

      for (const adset of adsets) {
        const { age, audience } = summarizeTargeting(
          adset.targeting as Record<string, unknown>
        );
        await prisma.adSet.upsert({
          where: { metaAdSetId: adset.id },
          create: {
            metaAdSetId: adset.id,
            name: adset.name,
            status: adset.status,
            targetingSummary: `${age} · ${audience}`,
            campaignId: campaign.id,
          },
          update: {
            name: adset.name,
            status: adset.status,
            targetingSummary: `${age} · ${audience}`,
          },
        });
      }
    }

    const inactive = await prisma.campaign.findMany({
      where: {
        metaConnectionId: connection.id,
        OR: [
          { status: { not: "ACTIVE" } },
          ...(syncedMetaIds.length > 0
            ? [{ metaCampaignId: { notIn: syncedMetaIds } }]
            : [{ metaCampaignId: { not: "" } }]),
        ],
      },
      select: { id: true },
    });

    if (inactive.length > 0) {
      const ids = inactive.map((c) => c.id);
      await prisma.creative.deleteMany({ where: { campaignId: { in: ids } } });
      await prisma.adSet.deleteMany({ where: { campaignId: { in: ids } } });
      await prisma.campaign.deleteMany({ where: { id: { in: ids } } });
    }

    const allInDb = await prisma.campaign.findMany({
      select: { id: true, metaCampaignId: true },
    });
    const fakeIds = allInDb
      .filter((c) => !isRealMetaCampaignId(c.metaCampaignId))
      .map((c) => c.id);
    if (fakeIds.length > 0) {
      await prisma.creative.deleteMany({ where: { campaignId: { in: fakeIds } } });
      await prisma.adSet.deleteMany({ where: { campaignId: { in: fakeIds } } });
      await prisma.lead.deleteMany({ where: { campaignId: { in: fakeIds } } });
      await prisma.campaign.deleteMany({ where: { id: { in: fakeIds } } });
    }

    const activeRows = await prisma.campaign.findMany({
      where: { metaConnectionId: connection.id, status: "ACTIVE" },
    });

    const periodPreset = getMetaInsightsDatePreset();
    const [insPeriod, insToday, insYesterday] = await Promise.all([
      fetchActiveAccountInsights(config, periodPreset),
      fetchActiveAccountInsights(config, "today"),
      fetchActiveAccountInsights(config, "yesterday"),
    ]);

    const aggSpendToday = insToday.spend;
    const aggSpendYesterday = insYesterday.spend;
    const aggSpend7d = insPeriod.spend;
    const aggImpressions = insPeriod.impressions;
    const aggClicks = insPeriod.clicks;
    const aggReach = insPeriod.reach;
    const aggRevenue = activeRows.reduce((s, c) => s + c.revenue, 0);
    const aggFreq = insPeriod.frequency;

    const activeIds = activeRows.map((c) => c.id);
    const apiEventsActive = await prisma.lead.count({
      where: {
        campaignId: { in: activeIds },
        createdAt: { gte: new Date(Date.now() - 86400000) },
        OR: [{ source: "api" }, { source: "meta_ads" }],
      },
    });

    const leadsMeta = activeRows.reduce((s, c) => s + c.metaLeads, 0);
    const conversionsMeta = activeRows.reduce((s, c) => s + c.conversions, 0);
    const sitePurchasesMeta = activeRows
      .filter((c) => !isLeadCampaignObjective(c.objective))
      .reduce((s, c) => s + c.sitePurchases, 0);
    let pixelHealth = "ok";
    if (apiEventsActive === 0 && aggSpend7d > 50) pixelHealth = "warning";
    if (leadsMeta === 0 && aggSpend7d > 200) pixelHealth = "warning";

    const relinked = await relinkOrphanLeads();
    const pages = await discoverPages(config);
    await enrichCreativeLeadDestinations(config, pages);

    let leadsSynced = 0;
    let leadsSyncNote: string | null = null;
    try {
      const leadResult = await syncMetaLeads(config);
      leadsSynced = leadResult.count;
      if (leadResult.count === 0 && leadResult.status !== "ok") {
        leadsSyncNote = leadResult.message;
      }
    } catch (err) {
      console.error("[meta/sync] leads:", err);
      leadsSyncNote =
        err instanceof Error ? err.message : "Erro ao importar leads";
    }

    await prisma.accountMetrics.upsert({
      where: { id: "main" },
      create: {
        id: "main",
        spendToday: aggSpendToday,
        spendYesterday: aggSpendYesterday,
        spendLast7d: aggSpend7d,
        revenue: aggRevenue,
        impressions: aggImpressions,
        clicks: aggClicks,
        reach: aggReach,
        frequency: aggFreq,
        leadsMeta,
        conversions: conversionsMeta,
        sitePurchases: sitePurchasesMeta,
        pixelHealth,
        apiEventsReceived: apiEventsActive,
        apiStatus: "ok",
        leadsSyncNote,
        syncedAt: new Date(),
      },
      update: {
        spendToday: aggSpendToday,
        spendYesterday: aggSpendYesterday,
        spendLast7d: aggSpend7d,
        revenue: aggRevenue,
        impressions: aggImpressions,
        clicks: aggClicks,
        reach: aggReach,
        frequency: aggFreq,
        leadsMeta,
        conversions: conversionsMeta,
        sitePurchases: sitePurchasesMeta,
        pixelHealth,
        apiEventsReceived: apiEventsActive,
        apiStatus: "ok",
        leadsSyncNote,
        syncedAt: new Date(),
      },
    });

    await relinkOrphanLeads();

    invalidateDashboardCache();

    return NextResponse.json({
      ok: true,
      source: "meta_ads_manager",
      campaigns: campaignsSynced,
      ads: adsSynced,
      leads: leadsSynced,
      leadsRelinked: relinked,
      leadsSyncNote,
      syncedAt: new Date().toISOString(),
    });
  } catch (e) {
    await prisma.accountMetrics.upsert({
      where: { id: "main" },
      create: {
        id: "main",
        apiStatus: "error",
        pixelHealth: "warning",
        syncedAt: new Date(),
      },
      update: { apiStatus: "error", syncedAt: new Date() },
    });
    const message = e instanceof Error ? e.message : "Erro ao sincronizar";
    return NextResponse.json({ ok: false, message }, { status: 500 });
  } finally {
    releaseMetaSync();
  }
}
