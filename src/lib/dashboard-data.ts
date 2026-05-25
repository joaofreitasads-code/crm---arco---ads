import { prisma } from "@/lib/db";
import { ACTIVE_CAMPAIGN_WHERE } from "@/lib/campaign-filters";
import { CRM_LEAD_WHERE, leadsForCampaigns } from "@/lib/lead-filters";
import {
  aggregateFromActiveCampaigns,
  buildGlobalKpis,
  type LeadStats,
} from "@/lib/dashboard-aggregates";
import { computeCampaignMetrics, type CampaignMetrics } from "@/lib/campaign-metrics";
import {
  buildCreativeHighlights,
  type CreativeHighlightsPayload,
} from "@/lib/creative-highlights";
import {
  getMetaInsightsPeriodLabel,
  getMetaInsightsPeriodShort,
} from "@/lib/meta-insights-config";
import { isLeadCampaignObjective } from "@/lib/meta-ads";

export type MetricStatus = "good" | "bad" | "neutral" | "warning";

export type DashboardKpi = {
  key: string;
  label: string;
  value: string;
  status: MetricStatus;
  statusLabel: string;
  trend?: "up" | "down" | "neutral";
  hint?: string;
};

export type CampaignDashboardRow = {
  id: string;
  name: string;
  objective: string | null;
  status: string;
  metrics: CampaignMetrics & { conversaoVendas: number };
  winningCreative: string | null;
  bestHour: string | null;
  ageTargeting: string | null;
  audienceSummary: string | null;
  updatedAt: Date;
};

export type DashboardPayload = {
  syncedAt: Date | null;
  dataNote: string;
  kpis: DashboardKpi[];
  campaigns: CampaignDashboardRow[];
  campaignReturns: Array<{
    id: string;
    name: string;
    spend: number;
    revenue: number;
    roas: number;
    profit: number;
  }>;
  pixelHealth: string;
  pixelHealthLabel: string;
  apiEventsReceived: number;
  apiStatus: string;
  creativeHighlights: CreativeHighlightsPayload;
};

const fmt = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});
const fmtN = new Intl.NumberFormat("pt-BR");
const fmtP = (n: number) => `${(n * 100).toFixed(1)}%`;

function statusRoas(roas: number): { status: MetricStatus; label: string } {
  if (roas >= 2) return { status: "good", label: "Verde" };
  if (roas >= 1) return { status: "warning", label: "Atenção" };
  return { status: "bad", label: "Vermelho" };
}

function statusCpa(cpa: number): { status: MetricStatus; label: string } {
  const target = parseFloat(process.env.TARGET_CPA ?? "150");
  if (cpa === 0) return { status: "neutral", label: "Sem vendas" };
  if (cpa <= target) return { status: "good", label: "Dentro da meta" };
  if (cpa <= target * 1.2) return { status: "warning", label: "Acima da meta" };
  return { status: "bad", label: "Fora da meta" };
}

function statusCtr(ctr: number): { status: MetricStatus; label: string } {
  if (ctr >= 0.015) return { status: "good", label: "Bom" };
  if (ctr >= 0.008) return { status: "warning", label: "Médio" };
  return { status: "bad", label: "Ruim" };
}

function statusCpm(cpm: number): { status: MetricStatus; label: string } {
  const max = parseFloat(process.env.MAX_CPM ?? "80");
  if (cpm === 0) return { status: "neutral", label: "—" };
  if (cpm <= max) return { status: "good", label: "Baixo" };
  if (cpm <= max * 1.3) return { status: "warning", label: "Médio" };
  return { status: "bad", label: "Alto" };
}

function statusLeadsTrend(current: number, previous: number): {
  status: MetricStatus;
  label: string;
  trend: "up" | "down" | "neutral";
} {
  if (previous === 0)
    return { status: "neutral", label: "Sem histórico", trend: "neutral" };
  if (current > previous * 1.1)
    return { status: "good", label: "Crescendo", trend: "up" };
  if (current < previous * 0.9)
    return { status: "bad", label: "Caindo", trend: "down" };
  return { status: "neutral", label: "Estável", trend: "neutral" };
}

export async function fetchLeadStats(campaignIds: string[]): Promise<LeadStats> {
  if (campaignIds.length === 0) {
    return { total: 0, last7d: 0, prev7d: 0, sales: 0, revenue: 0 };
  }

  const base = leadsForCampaigns(campaignIds);
  const now = new Date();
  const sevenDaysAgo = new Date(now.getTime() - 7 * 86400000);
  const fourteenDaysAgo = new Date(now.getTime() - 14 * 86400000);

  const [total, last7d, prev7d, sales, revenue] = await Promise.all([
    prisma.lead.count({ where: base }),
    prisma.lead.count({
      where: { ...base, createdAt: { gte: sevenDaysAgo } },
    }),
    prisma.lead.count({
      where: {
        ...base,
        createdAt: { gte: fourteenDaysAgo, lt: sevenDaysAgo },
      },
    }),
    prisma.lead.count({ where: { ...base, saleClosed: true } }),
    prisma.lead.aggregate({
      where: { ...base, saleClosed: true },
      _sum: { saleValue: true },
    }),
  ]);

  return {
    total,
    last7d,
    prev7d,
    sales,
    revenue: revenue._sum.saleValue ?? 0,
  };
}

async function loadActiveCampaigns() {
  return prisma.campaign.findMany({
    where: ACTIVE_CAMPAIGN_WHERE,
    select: {
      id: true,
      name: true,
      objective: true,
      status: true,
      spend: true,
      spendToday: true,
      spendYesterday: true,
      impressions: true,
      clicks: true,
      reach: true,
      frequency: true,
      revenue: true,
      conversions: true,
      sitePurchases: true,
      conversionRate: true,
      cpc: true,
      cpm: true,
      bestPerformanceHour: true,
      ageTargeting: true,
      audienceSummary: true,
      winningCreativeName: true,
      updatedAt: true,
      creatives: {
        select: { name: true },
        orderBy: { roas: "desc" },
        take: 1,
      },
      _count: {
        select: {
          leads: { where: CRM_LEAD_WHERE },
        },
      },
    },
    orderBy: { updatedAt: "desc" },
  });
}

/** Uma query para todas as campanhas (evita N+1). */
async function batchBestPerformanceHours(
  campaignIds: string[]
): Promise<Record<string, string>> {
  if (campaignIds.length === 0) return {};

  const leads = await prisma.lead.findMany({
    where: { campaignId: { in: campaignIds }, ...CRM_LEAD_WHERE },
    select: { campaignId: true, createdAt: true },
    take: 3000,
    orderBy: { createdAt: "desc" },
  });

  const hoursByCampaign = new Map<string, number[]>();
  for (const id of campaignIds) {
    hoursByCampaign.set(id, new Array(24).fill(0));
  }

  for (const lead of leads) {
    if (!lead.campaignId) continue;
    const bucket = hoursByCampaign.get(lead.campaignId);
    if (bucket) bucket[lead.createdAt.getHours()]++;
  }

  const result: Record<string, string> = {};
  for (const [id, hours] of hoursByCampaign) {
    const total = hours.reduce((a, b) => a + b, 0);
    if (total < 3) continue;
    const max = Math.max(...hours);
    const hour = hours.indexOf(max);
    result[id] =
      `${String(hour).padStart(2, "0")}:00 – ${String(hour + 1).padStart(2, "0")}:00`;
  }

  return result;
}

export async function buildDashboard(): Promise<DashboardPayload> {
  const [account, campaigns] = await Promise.all([
    prisma.accountMetrics.findUnique({ where: { id: "main" } }),
    loadActiveCampaigns(),
  ]);

  const campaignIds = campaigns.map((c) => c.id);
  const needsBestHour = campaigns
    .filter((c) => !c.bestPerformanceHour)
    .map((c) => c.id);

  const [leadStats, salesByCampaign, creativeHighlights, bestHours] =
    await Promise.all([
      fetchLeadStats(campaignIds),
      campaignIds.length > 0
        ? prisma.lead.groupBy({
            by: ["campaignId"],
            where: { saleClosed: true, campaignId: { in: campaignIds } },
            _count: true,
            _sum: { saleValue: true },
          })
        : Promise.resolve([]),
      buildCreativeHighlights(),
      batchBestPerformanceHours(needsBestHour),
    ]);

  const agg = aggregateFromActiveCampaigns(campaigns, account);
  const g = buildGlobalKpis(agg, leadStats);

  const roasS = statusRoas(g.roas);
  const cpaS = statusCpa(g.cpa);
  const ctrS = statusCtr(agg.ctr);
  const cpmS = statusCpm(agg.cpm);
  const leadsS = statusLeadsTrend(g.leadsLast7, g.leadsPrev7);

  const periodLabel = getMetaInsightsPeriodLabel();
  const periodShort = getMetaInsightsPeriodShort();
  const periodHint = `Gerenciador de Anúncios Meta · período: ${periodLabel} · use Atualizar do Meta para sync`;

  const kpis: DashboardKpi[] = [
    { key: "spend_today", label: "Gasto hoje", value: fmt.format(agg.spendToday), status: "neutral", statusLabel: "Hoje", hint: periodHint },
    { key: "spend_yesterday", label: "Gasto ontem", value: fmt.format(agg.spendYesterday), status: "neutral", statusLabel: "Ontem", hint: periodHint },
    { key: "spend_7d", label: `Gasto (${periodShort})`, value: fmt.format(g.investimento), status: "neutral", statusLabel: periodShort, hint: periodHint },
    { key: "roas", label: "ROAS geral", value: `${g.roas.toFixed(2)}x`, status: roasS.status, statusLabel: roasS.label, hint: `Receita ÷ gasto · ${periodShort}` },
    {
      key: "roi",
      label: "ROI",
      value: fmtP(g.roi),
      status: g.roi >= 0 ? "good" : "bad",
      statusLabel: g.roi >= 0 ? "Positivo" : "Negativo",
      hint: `(Receita − gasto) ÷ gasto · ${periodShort}`,
    },
    { key: "cpa", label: "CPA geral", value: fmt.format(g.cpa), status: cpaS.status, statusLabel: cpaS.label, hint: "Gasto ÷ compras no site (Meta)" },
    { key: "leads", label: "Leads (campanhas ativas)", value: fmtN.format(g.leadsTotal), status: leadsS.status, statusLabel: leadsS.label, trend: leadsS.trend, hint: "CRM vinculados" },
    { key: "cpl", label: "CPL", value: fmt.format(g.cpl), status: g.cpl > 0 && g.cpl <= 80 ? "good" : g.cpl === 0 ? "neutral" : "bad", statusLabel: g.cpl <= 80 ? "OK" : "Alto", hint: `Gasto ÷ leads CRM · ${periodShort}` },
    { key: "ctr", label: "CTR", value: fmtP(agg.ctr), status: ctrS.status, statusLabel: ctrS.label, hint: "Conta Meta · campanhas ativas" },
    { key: "cpm", label: "CPM", value: fmt.format(agg.cpm), status: cpmS.status, statusLabel: cpmS.label },
    { key: "reach", label: "Alcance", value: fmtN.format(agg.reach), status: "neutral", statusLabel: periodShort, hint: `Pessoas únicas · ${periodLabel}` },
    { key: "conv_rate", label: "Taxa de conversão", value: fmtP(g.taxaConversao), status: g.taxaConversao >= 0.1 ? "good" : "warning", statusLabel: g.taxaConversao >= 0.1 ? "Boa" : "Baixa", hint: "Compras Meta ÷ leads ou cliques" },
    { key: "cac", label: "CAC", value: fmt.format(g.cac), status: cpaS.status, statusLabel: cpaS.label },
    { key: "ticket", label: "Ticket médio", value: fmt.format(g.ticketMedio), status: "neutral", statusLabel: "Por venda" },
    { key: "vendas", label: "Qtd. vendas", value: fmtN.format(g.vendas), status: g.vendas > 0 ? "good" : "neutral", statusLabel: "Compras no site", hint: "Campanhas de vendas · Gerenciador Meta" },
    { key: "pixel", label: "Pixel health", value: account?.pixelHealth === "ok" ? "OK" : account?.pixelHealth ?? "—", status: account?.pixelHealth === "ok" ? "good" : account?.pixelHealth === "warning" ? "warning" : "bad", statusLabel: account?.pixelHealth === "ok" ? "Saudável" : "Verificar" },
  ];

  const salesMap = Object.fromEntries(
    salesByCampaign.map((s) => [
      s.campaignId!,
      { vendas: s._count, receita: s._sum.saleValue ?? 0 },
    ])
  );

  const campaignRows: CampaignDashboardRow[] = campaigns.map((c) => {
    const sales = salesMap[c.id] ?? { vendas: 0, receita: 0 };
    const m = computeCampaignMetrics(c, c._count.leads, sales.vendas, sales.receita);
    const vendasMeta = isLeadCampaignObjective(c.objective) ? 0 : (c.sitePurchases ?? 0);
    const vendasTotal = Math.max(vendasMeta, sales.vendas);
    const conversaoVendas =
      c._count.leads > 0
        ? vendasTotal / c._count.leads
        : c.clicks > 0 && vendasMeta > 0
          ? vendasMeta / c.clicks
          : 0;

    return {
      id: c.id,
      name: c.name,
      objective: c.objective,
      status: c.status,
      metrics: { ...m, conversaoVendas },
      winningCreative: c.winningCreativeName ?? c.creatives[0]?.name ?? null,
      bestHour: c.bestPerformanceHour ?? bestHours[c.id] ?? null,
      ageTargeting: c.ageTargeting,
      audienceSummary: c.audienceSummary,
      updatedAt: c.updatedAt,
    };
  });

  const pixelHealth = account?.pixelHealth ?? "unknown";
  const pixelHealthLabel =
    pixelHealth === "ok"
      ? "Pixel operando"
      : pixelHealth === "warning"
        ? "Pixel instável"
        : "Verificar pixel";

  return {
    syncedAt: account?.syncedAt ?? campaigns[0]?.updatedAt ?? null,
    dataNote: periodHint,
    kpis,
    creativeHighlights,
    campaigns: campaignRows,
    campaignReturns: campaignRows.map((row) => ({
      id: row.id,
      name: row.name,
      spend: row.metrics.spend,
      revenue: row.metrics.revenue,
      roas: row.metrics.roas,
      profit: row.metrics.lucro,
    })),
    pixelHealth,
    pixelHealthLabel,
    apiEventsReceived: account?.apiEventsReceived ?? 0,
    apiStatus: account?.apiStatus ?? "ok",
  };
}
