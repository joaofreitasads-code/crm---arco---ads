/**
 * Compara Gerenciador (API Meta) × SQLite × buildDashboard()
 */
import "dotenv/config";
import { prisma } from "../src/lib/db";
import { buildDashboard } from "../src/lib/dashboard-data";
import { aggregateFromActiveCampaigns, buildGlobalKpis } from "../src/lib/dashboard-aggregates";
import { ACTIVE_CAMPAIGN_WHERE } from "../src/lib/campaign-filters";
import { fetchLeadStats } from "../src/lib/dashboard-data";
import {
  fetchMetaCampaigns,
  fetchAccountInsights,
  parseInsight,
  getMetaConfig,
} from "../src/lib/meta-ads";
import { getMetaInsightsDatePreset } from "../src/lib/meta-insights-config";

const preset = getMetaInsightsDatePreset();

async function accountInsights(config: ReturnType<typeof getMetaConfig>) {
  if (!config) return null;
  const [period, today, yesterday] = await Promise.all([
    fetchAccountInsights(config, preset === "maximum" ? "last_7d" : preset as "last_7d"),
    fetchAccountInsights(config, "today"),
    fetchAccountInsights(config, "yesterday"),
  ]);
  // maximum needs direct API call
  const act = config.adAccountId.startsWith("act_")
    ? config.adAccountId
    : `act_${config.adAccountId}`;
  const fields =
    "spend,impressions,clicks,reach,frequency,cpc,cpm,ctr,inline_link_clicks,cost_per_inline_link_click,actions,action_values,cost_per_action_type";
  const maxUrl = `https://graph.facebook.com/v21.0/${act}/insights?date_preset=maximum&fields=${fields}&access_token=${config.accessToken}`;
  const maxRes = await fetch(maxUrl, { cache: "no-store" });
  const maxJson = (await maxRes.json()) as { data: unknown[] };
  const periodIns =
    preset === "maximum"
      ? parseInsight(maxJson as { data: Parameters<typeof parseInsight>[0] extends { data?: infer D } ? D : never })
      : period;

  return { period: periodIns, today, yesterday };
}

async function main() {
  const config = getMetaConfig();
  if (!config) {
    console.error("META não configurado");
    process.exit(1);
  }

  console.log("Período CRM:", preset);
  console.log("---\n");

  const { data: metaCampaigns } = await fetchMetaCampaigns(config);
  const activeMeta = metaCampaigns.filter((c) => c.effective_status === "ACTIVE" || c.status === "ACTIVE");

  let metaSum = {
    spend: 0,
    impressions: 0,
    clicks: 0,
    reach: 0,
    revenue: 0,
    purchases: 0,
    linkClicks: 0,
    pageViews: 0,
  };

  for (const mc of activeMeta) {
    const ins = parseInsight(mc.insights);
    metaSum.spend += ins.spend;
    metaSum.impressions += ins.impressions;
    metaSum.clicks += ins.clicks;
    metaSum.reach += ins.reach;
    metaSum.revenue += ins.revenue;
    metaSum.purchases += ins.conversions;
    metaSum.linkClicks += ins.linkClicks;
    metaSum.pageViews += ins.pageViews;
    console.log(`[Meta] ${mc.name}`);
    console.log(
      `  gasto=${ins.spend.toFixed(2)} compras=${ins.conversions} receita=${ins.revenue.toFixed(2)} alcance=${ins.reach} cliques=${ins.clicks} views=${ins.pageViews}`
    );
  }

  const dbCampaigns = await prisma.campaign.findMany({ where: ACTIVE_CAMPAIGN_WHERE });
  let dbSum = { spend: 0, purchases: 0, revenue: 0, reach: 0, spendToday: 0, spendYesterday: 0 };
  for (const c of dbCampaigns) {
    dbSum.spend += c.spend;
    dbSum.purchases += c.conversions;
    dbSum.revenue += c.revenue;
    dbSum.reach += c.reach;
    dbSum.spendToday += c.spendToday;
    dbSum.spendYesterday += c.spendYesterday;
  }

  const acct = await accountInsights(config);
  const dash = await buildDashboard();
  const agg = aggregateFromActiveCampaigns(dbCampaigns);
  const g = buildGlobalKpis(agg, await fetchLeadStats(dbCampaigns.map((c) => c.id)));

  console.log("\n=== TOTAIS ===");
  console.log("Meta (soma campanhas):", metaSum);
  console.log("DB (soma campanhas):", dbSum);
  if (acct) {
    console.log("Meta CONTA período:", {
      spend: acct.period.spend,
      reach: acct.period.reach,
      impressions: acct.period.impressions,
      clicks: acct.period.clicks,
      purchases: acct.period.conversions,
      revenue: acct.period.revenue,
    });
    console.log("Meta CONTA hoje/ontem:", {
      today: acct.today.spend,
      yesterday: acct.yesterday.spend,
    });
  }
  console.log("Dashboard KPIs:", {
    investimento: g.investimento,
    faturamento: g.faturamento,
    vendas: g.vendas,
    roas: g.roas,
    alcance: agg.reach,
    ctr: agg.ctr,
    spendToday: agg.spendToday,
    spendYesterday: agg.spendYesterday,
  });

  const diffs: string[] = [];
  if (Math.abs(metaSum.spend - dbSum.spend) > 0.02) diffs.push(`gasto período: meta ${metaSum.spend} vs db ${dbSum.spend}`);
  if (metaSum.purchases !== dbSum.purchases) diffs.push(`compras: meta ${metaSum.purchases} vs db ${dbSum.purchases}`);
  if (Math.abs(metaSum.revenue - dbSum.revenue) > 0.02) diffs.push(`receita: meta ${metaSum.revenue} vs db ${dbSum.revenue}`);
  if (acct && Math.abs(acct.period.reach - agg.reach) > 1) {
    diffs.push(`alcance: conta meta ${acct.period.reach} vs dashboard soma ${agg.reach}`);
  }

  console.log("\n=== DIVERGÊNCIAS ===");
  console.log(diffs.length ? diffs.join("\n") : "Nenhuma divergência crítica campanha×DB");

  await prisma.$disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
