import { prisma } from "@/lib/db";
import { ACTIVE_CAMPAIGN_WHERE } from "@/lib/campaign-filters";
import type { CampaignMetrics } from "@/lib/campaign-metrics";

export type AlertCategory = "system" | "campaign" | "creative";

export type AlertInput = {
  category: AlertCategory;
  type: string;
  severity: "warning" | "critical";
  message: string;
  entityId?: string;
  entityName?: string;
  campaignId?: string;
};

const TARGET_CPA = parseFloat(process.env.TARGET_CPA ?? "150");
const TARGET_ROAS = parseFloat(process.env.TARGET_ROAS ?? "2");
const MAX_FREQUENCY = parseFloat(process.env.MAX_FREQUENCY ?? "3.5");
const MAX_CPM = parseFloat(process.env.MAX_CPM ?? "80");

const ALERT_LABELS: Record<string, string> = {
  cpa_high: "CPA alto",
  roas_drop: "ROAS baixo",
  cpm_spike: "CPM alto",
  frequency_saturation: "Frequência alta",
  no_conversions: "Sem conversões",
  leads_drop: "Queda de leads",
  conversion_drop: "Conversão baixa",
  creative_saturation: "Criativo saturado",
  creative_weak: "CTR baixo",
  pixel_health: "Pixel",
  api_down: "API Meta",
  no_api_events: "Eventos API",
  sync_stale: "Sync desatualizada",
};

export function getAlertLabel(type: string): string {
  return ALERT_LABELS[type] ?? type;
}

export function evaluateCampaignAlerts(
  campaign: {
    id: string;
    name: string;
    frequency: number;
    status: string;
  },
  m: CampaignMetrics & { conversaoVendas?: number },
  prevLeads: number,
  currentLeads: number
): AlertInput[] {
  if (campaign.status !== "ACTIVE") return [];

  const alerts: AlertInput[] = [];
  const base = {
    category: "campaign" as const,
    campaignId: campaign.id,
    entityId: campaign.id,
    entityName: campaign.name,
  };

  if (m.cpa > TARGET_CPA * 1.3 && m.spend > 50) {
    alerts.push({
      ...base,
      type: "cpa_high",
      severity: "critical",
      message: `CPA ${formatBRL(m.cpa)} — meta R$ ${TARGET_CPA}`,
    });
  }

  if (m.roas < TARGET_ROAS * 0.7 && m.spend > 80) {
    alerts.push({
      ...base,
      type: "roas_drop",
      severity: "critical",
      message: `ROAS ${m.roas.toFixed(2)}x — meta ${TARGET_ROAS}x`,
    });
  }

  if (m.cpm > MAX_CPM) {
    alerts.push({
      ...base,
      type: "cpm_spike",
      severity: "warning",
      message: `CPM ${formatBRL(m.cpm)} — limite R$ ${MAX_CPM}`,
    });
  }

  if (campaign.frequency >= MAX_FREQUENCY) {
    alerts.push({
      ...base,
      type: "frequency_saturation",
      severity: "warning",
      message: `Frequência ${campaign.frequency.toFixed(1)} — audiência saturada`,
    });
  }

  if (m.spend > 100 && m.vendas === 0) {
    alerts.push({
      ...base,
      type: "no_conversions",
      severity: "critical",
      message: "Sem vendas no CRM no período (7 dias)",
    });
  }

  if (prevLeads > 5 && currentLeads < prevLeads * 0.6) {
    alerts.push({
      ...base,
      type: "leads_drop",
      severity: "warning",
      message: `Leads: ${prevLeads} → ${currentLeads} (queda)`,
    });
  }

  const conv = m.conversaoVendas ?? m.conversionRate;
  if (conv < 0.05 && currentLeads > 10) {
    alerts.push({
      ...base,
      type: "conversion_drop",
      severity: "warning",
      message: `Taxa de conversão ${(conv * 100).toFixed(1)}%`,
    });
  }

  return alerts;
}

export function evaluateCreativeAlerts(
  creative: {
    id: string;
    name: string;
    frequency: number;
    ctr: number;
    roas: number;
    spend: number;
  },
  campaign: { id: string; name: string; status: string }
): AlertInput[] {
  if (campaign.status !== "ACTIVE") return [];

  const alerts: AlertInput[] = [];
  const base = {
    category: "creative" as const,
    campaignId: campaign.id,
    entityId: creative.id,
    entityName: creative.name,
  };

  if (creative.frequency >= MAX_FREQUENCY && creative.spend > 30) {
    alerts.push({
      ...base,
      type: "creative_saturation",
      severity: "warning",
      message: "Alta frequência — trocar criativo",
    });
  }

  if (creative.ctr < 0.008 && creative.spend > 50) {
    alerts.push({
      ...base,
      type: "creative_weak",
      severity: "warning",
      message: `CTR ${(creative.ctr * 100).toFixed(2)}% — desempenho fraco`,
    });
  }

  return alerts;
}

export function evaluateSystemAlerts(opts: {
  pixelHealth: string;
  apiStatus: string;
  apiEvents: number;
  hoursSinceSync: number;
}): AlertInput[] {
  const alerts: AlertInput[] = [];
  const base = { category: "system" as const };

  if (opts.pixelHealth === "error" || opts.pixelHealth === "warning") {
    alerts.push({
      ...base,
      type: "pixel_health",
      severity: opts.pixelHealth === "error" ? "critical" : "warning",
      message:
        opts.pixelHealth === "error"
          ? "Pixel com problemas — eventos não chegando"
          : "Pixel instável — verifique no Events Manager",
    });
  }

  if (opts.apiStatus === "error") {
    alerts.push({
      ...base,
      type: "api_down",
      severity: "critical",
      message: "Falha na última sincronização com o Meta",
    });
  }

  if (opts.apiEvents === 0 && opts.hoursSinceSync < 24) {
    alerts.push({
      ...base,
      type: "no_api_events",
      severity: "warning",
      message: "Nenhum lead captado nas últimas 24h",
    });
  }

  if (opts.hoursSinceSync > 6) {
    alerts.push({
      ...base,
      type: "sync_stale",
      severity: "warning",
      message: `Última atualização há ${Math.round(opts.hoursSinceSync)}h — clique em Atualizar dados`,
    });
  }

  return alerts;
}

/** Recria alertas do zero — só campanhas ativas + sistema. */
export async function replaceAlertsForActiveCampaigns(alerts: AlertInput[]) {
  await prisma.alert.deleteMany({ where: { dismissed: false } });

  if (alerts.length === 0) return;

  await prisma.alert.createMany({
    data: alerts.map((a) => ({
      category: a.category,
      type: a.type,
      severity: a.severity,
      message: a.message,
      entityId: a.entityId ?? null,
      entityName: a.entityName ?? null,
      campaignId: a.campaignId ?? null,
    })),
  });
}

export type GroupedAlerts = {
  system: Array<{
    id: string;
    type: string;
    label: string;
    severity: string;
    message: string;
  }>;
  campaigns: Array<{
    campaignId: string;
    campaignName: string;
    criticalCount: number;
    warningCount: number;
    items: Array<{
      id: string;
      type: string;
      label: string;
      severity: string;
      message: string;
      category: string;
      entityName: string | null;
    }>;
  }>;
  totalCount: number;
};

export async function getGroupedActiveAlerts(): Promise<GroupedAlerts> {
  const activeCampaigns = await prisma.campaign.findMany({
    where: ACTIVE_CAMPAIGN_WHERE,
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });
  const activeIds = new Set(activeCampaigns.map((c) => c.id));
  const nameById = Object.fromEntries(
    activeCampaigns.map((c) => [c.id, c.name])
  );

  const raw = await prisma.alert.findMany({
    where: { dismissed: false },
    orderBy: [{ severity: "asc" }, { createdAt: "desc" }],
  });

  const system: GroupedAlerts["system"] = [];
  const byCampaign = new Map<string, GroupedAlerts["campaigns"][0]["items"]>();

  for (const c of activeCampaigns) {
    byCampaign.set(c.id, []);
  }

  for (const a of raw) {
    if (a.category === "system") {
      system.push({
        id: a.id,
        type: a.type,
        label: getAlertLabel(a.type),
        severity: a.severity,
        message: a.message,
      });
      continue;
    }

    const campId = a.campaignId ?? a.entityId;
    if (!campId || !activeIds.has(campId)) continue;

    const items = byCampaign.get(campId) ?? [];
    items.push({
      id: a.id,
      type: a.type,
      label: getAlertLabel(a.type),
      severity: a.severity,
      message: a.message,
      category: a.category,
      entityName: a.entityName,
    });
    byCampaign.set(campId, items);
  }

  const campaigns = activeCampaigns
    .map((c) => {
      const items = byCampaign.get(c.id) ?? [];
      return {
        campaignId: c.id,
        campaignName: nameById[c.id],
        criticalCount: items.filter((i) => i.severity === "critical").length,
        warningCount: items.filter((i) => i.severity === "warning").length,
        items,
      };
    })
    .filter((g) => g.items.length > 0);

  const totalCount =
    system.length + campaigns.reduce((s, g) => s + g.items.length, 0);

  return { system, campaigns, totalCount };
}

function formatBRL(n: number) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    maximumFractionDigits: 0,
  }).format(n);
}
