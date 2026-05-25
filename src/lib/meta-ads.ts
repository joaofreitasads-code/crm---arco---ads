import { getMetaInsightsDatePreset } from "@/lib/meta-insights-config";

const META_API = "https://graph.facebook.com/v21.0";
const INSIGHTS_FIELDS =
  "spend,impressions,clicks,reach,frequency,cpc,cpm,ctr,inline_link_clicks,cost_per_inline_link_click,actions,action_values,cost_per_action_type,results,cost_per_result";

export type MetaConfig = {
  accessToken: string;
  adAccountId: string;
};

export function getMetaConfig(): MetaConfig | null {
  const accessToken =
    process.env.META_ACCESS_TOKEN?.trim() ||
    process.env.META_APP_ACCESS_TOKEN?.trim();
  const adAccountId = process.env.META_AD_ACCOUNT_ID?.trim();

  if (!accessToken || !adAccountId) return null;
  return { accessToken, adAccountId: adAccountId.replace(/^act_/, "") };
}

type InsightRow = {
  spend?: string;
  impressions?: string;
  clicks?: string;
  reach?: string;
  frequency?: string;
  cpc?: string;
  cpm?: string;
  ctr?: string;
  inline_link_clicks?: string;
  cost_per_inline_link_click?: string;
  actions?: Array<{ action_type: string; value: string }>;
  action_values?: Array<{ action_type: string; value: string }>;
  cost_per_action_type?: Array<{ action_type: string; value: string }>;
  results?: Array<{
    indicator?: string;
    values?: Array<{ value?: string }>;
  }>;
  cost_per_result?: Array<{
    indicator?: string;
    values?: Array<{ value?: string }>;
  }>;
};

export type MetaCampaignRow = {
  id: string;
  name: string;
  status: string;
  effective_status?: string;
  objective?: string;
  daily_budget?: string;
  insights?: { data: InsightRow[] };
};

export type MetaAdRow = {
  id: string;
  name: string;
  status: string;
  creative?: {
    thumbnail_url?: string;
    body?: string;
    title?: string;
    call_to_action_type?: string;
    object_type?: string;
    effective_object_story_id?: string;
  };
  insights?: { data: InsightRow[] };
};

export type MetaAdSetRow = {
  id: string;
  name: string;
  status: string;
  targeting?: Record<string, unknown>;
};

/** Tipos de compra que o Gerenciador de Anúncios reporta (mesmo evento, várias chaves). */
/** Compras no site — rótulo do Gerenciador de Anúncios. */
const SITE_PURCHASE_COUNT_PRIORITY = [
  "onsite_web_purchase",
  "onsite_web_app_purchase",
] as const;

const SITE_PURCHASE_REVENUE_PRIORITY = [
  "onsite_web_purchase",
  "onsite_web_app_purchase",
] as const;

const PURCHASE_COUNT_PRIORITY = [
  "omni_purchase",
  "purchase",
  "offsite_conversion.fb_pixel_purchase",
  "onsite_web_purchase",
  "onsite_web_app_purchase",
  "web_in_store_purchase",
] as const;

const PURCHASE_REVENUE_PRIORITY = [
  "omni_purchase",
  "purchase",
  "offsite_conversion.fb_pixel_purchase",
  "onsite_web_purchase",
  "onsite_web_app_purchase",
  "web_in_store_purchase",
] as const;

function isSitePurchaseAction(actionType: string): boolean {
  return (
    actionType === "onsite_web_purchase" ||
    actionType === "onsite_web_app_purchase"
  );
}

function isPurchaseCountAction(actionType: string): boolean {
  if (isSitePurchaseAction(actionType)) return true;
  if (actionType === "omni_purchase" || actionType === "purchase") return true;
  if (actionType.endsWith(".purchase") || actionType.endsWith("_purchase")) {
    return true;
  }
  return (
    actionType.includes("fb_pixel_purchase") ||
    actionType === "offsite_conversion.fb_pixel_purchase"
  );
}

function isPurchaseRevenueAction(actionType: string): boolean {
  return (
    PURCHASE_REVENUE_PRIORITY.includes(
      actionType as (typeof PURCHASE_REVENUE_PRIORITY)[number]
    ) || isPurchaseCountAction(actionType)
  );
}

function pickMetric(
  rows: Array<{ action_type: string; value: string }> | undefined,
  priority: readonly string[],
  isMatch: (actionType: string) => boolean,
  parser: (v: string) => number
): number {
  if (!rows?.length) return 0;
  const byType = new Map<string, number>();
  for (const row of rows) {
    if (!isMatch(row.action_type)) continue;
    const n = parser(row.value);
    if (n > 0) byType.set(row.action_type, n);
  }
  for (const key of priority) {
    const v = byType.get(key);
    if (v != null && v > 0) return v;
  }
  return byType.size > 0 ? Math.max(...byType.values()) : 0;
}

/** Compras e receita do pixel — sem somar tipos duplicados do mesmo evento. */
export function extractMetaPurchaseMetrics(
  actions?: Array<{ action_type: string; value: string }>,
  actionValues?: Array<{ action_type: string; value: string }>
) {
  const sitePurchases = pickMetric(
    actions,
    SITE_PURCHASE_COUNT_PRIORITY,
    isSitePurchaseAction,
    (v) => parseInt(v, 10) || 0
  );
  const siteRevenue = pickMetric(
    actionValues,
    SITE_PURCHASE_REVENUE_PRIORITY,
    isSitePurchaseAction,
    (v) => parseFloat(v) || 0
  );
  const purchases =
    sitePurchases > 0
      ? sitePurchases
      : pickMetric(
          actions,
          PURCHASE_COUNT_PRIORITY,
          isPurchaseCountAction,
          (v) => parseInt(v, 10) || 0
        );
  const revenue =
    siteRevenue > 0
      ? siteRevenue
      : pickMetric(
          actionValues,
          PURCHASE_REVENUE_PRIORITY,
          isPurchaseRevenueAction,
          (v) => parseFloat(v) || 0
        );
  return { purchases, revenue, sitePurchases: purchases };
}

/** Campanha de captação de leads — resultado no Gerenciador é lead, não compra. */
export function isLeadCampaignObjective(objective?: string | null): boolean {
  const o = objective?.toUpperCase() ?? "";
  return o.includes("LEAD");
}

/** Resultado principal alinhado ao objetivo da campanha no Gerenciador. */
export function resolveCampaignPrimaryConversions(
  objective: string | null | undefined,
  ins: ReturnType<typeof parseInsight>
): number {
  if (isLeadCampaignObjective(objective)) {
    return ins.formResponses > 0
      ? ins.formResponses
      : ins.metaLeads > 0
        ? ins.metaLeads
        : ins.leads;
  }
  return ins.conversions;
}

const ACTIVE_CAMPAIGNS_FILTER = JSON.stringify([
  { field: "campaign.effective_status", operator: "IN", value: ["ACTIVE"] },
]);

/** Respostas ao formulário Respondi — resultado no Gerenciador (campanhas LEADS). */
function isRespondiConversionIndicator(indicator: string): boolean {
  const n = indicator.toLowerCase();
  return (
    n.includes("respondiconversion") ||
    n.includes("respondi_conversion") ||
    n.includes("respondi conversion")
  );
}

function isRespondiConversionAction(actionType: string): boolean {
  return isRespondiConversionIndicator(actionType);
}

function parseInsightMetricValue(raw?: string): number {
  if (!raw) return 0;
  const n = parseFloat(raw);
  return Number.isFinite(n) ? n : 0;
}

/** Contagem e custo/resultado de RespondiConversion (formulário). */
export function extractRespondiFormResponses(
  row: Pick<
    InsightRow,
    "results" | "cost_per_result" | "actions" | "spend"
  >
): { count: number; costPerResult: number } {
  let count = 0;
  let costPerResult = 0;

  for (const r of row.results ?? []) {
    if (isRespondiConversionIndicator(r.indicator ?? "")) {
      count = parseInsightMetricValue(r.values?.[0]?.value);
      break;
    }
  }

  for (const c of row.cost_per_result ?? []) {
    if (isRespondiConversionIndicator(c.indicator ?? "")) {
      costPerResult = parseInsightMetricValue(c.values?.[0]?.value);
      break;
    }
  }

  if (count === 0) {
    for (const a of row.actions ?? []) {
      if (isRespondiConversionAction(a.action_type)) {
        count = parseInsightMetricValue(a.value);
        break;
      }
    }
  }

  const spend = row.spend ? parseFloat(row.spend) : 0;
  if (costPerResult === 0 && count > 0 && spend > 0) {
    costPerResult = spend / count;
  }

  return { count, costPerResult };
}

const LEAD_COUNT_PRIORITY = [
  "omni_lead",
  "lead",
  "offsite_conversion.fb_pixel_lead",
  "onsite_conversion.lead_grouped",
] as const;

const LANDING_PAGE_PRIORITY = [
  "omni_landing_page_view",
  "landing_page_view",
] as const;

const COST_PER_RESULT_PRIORITY = [
  "onsite_web_purchase",
  "omni_purchase",
  "purchase",
  "offsite_conversion.fb_pixel_purchase",
  "lead",
  "link_click",
] as const;

function isLeadCountAction(actionType: string): boolean {
  if (actionType.includes("purchase")) return false;
  return (
    actionType === "lead" ||
    actionType.endsWith(".lead") ||
    actionType.includes("fb_pixel_lead") ||
    actionType === "omni_lead"
  );
}

function isLandingPageAction(actionType: string): boolean {
  return (
    actionType === "landing_page_view" ||
    actionType === "omni_landing_page_view"
  );
}

export function extractMetaEngagementMetrics(
  row: Pick<
    InsightRow,
    | "inline_link_clicks"
    | "cost_per_inline_link_click"
    | "actions"
    | "cost_per_action_type"
    | "results"
    | "cost_per_result"
    | "spend"
  >
) {
  const respondi = extractRespondiFormResponses(row);
  const linkClicksFromField = row.inline_link_clicks
    ? parseInt(row.inline_link_clicks, 10) || 0
    : 0;
  const linkClicksAction = pickMetric(
    row.actions,
    ["link_click"],
    (t) => t === "link_click",
    (v) => parseInt(v, 10) || 0
  );
  const linkClicks = linkClicksFromField || linkClicksAction;

  const pageViews = pickMetric(
    row.actions,
    LANDING_PAGE_PRIORITY,
    isLandingPageAction,
    (v) => parseInt(v, 10) || 0
  );

  const metaLeads =
    respondi.count > 0
      ? respondi.count
      : pickMetric(
          row.actions,
          LEAD_COUNT_PRIORITY,
          isLeadCountAction,
          (v) => parseInt(v, 10) || 0
        );

  let costPerResult =
    respondi.costPerResult > 0
      ? respondi.costPerResult
      : pickMetric(
          row.cost_per_action_type,
          COST_PER_RESULT_PRIORITY,
          (t) =>
            isPurchaseCountAction(t) ||
            t === "lead" ||
            t === "link_click" ||
            COST_PER_RESULT_PRIORITY.includes(
              t as (typeof COST_PER_RESULT_PRIORITY)[number]
            ),
          (v) => parseFloat(v) || 0
        );

  const spend = row.spend ? parseFloat(row.spend) : 0;
  const linkCpcField = row.cost_per_inline_link_click
    ? parseFloat(row.cost_per_inline_link_click) || 0
    : 0;
  const linkCpc =
    linkCpcField > 0
      ? linkCpcField
      : linkClicks > 0
        ? spend / linkClicks
        : 0;

  if (costPerResult === 0 && row.cost_per_action_type?.length) {
    const purchases = extractMetaPurchaseMetrics(row.actions).purchases;
    if (purchases > 0 && spend > 0) costPerResult = spend / purchases;
  }

  return { linkClicks, pageViews, metaLeads, costPerResult, linkCpc };
}

/** Meta envia CTR como % (ex: 2.5 = 2,5%) ou, em alguns casos, como razão. */
export function normalizeCtr(
  ctrField: string | undefined,
  clicks: number,
  impressions: number
): number {
  if (ctrField) {
    const raw = parseFloat(ctrField);
    if (!Number.isNaN(raw)) {
      return raw > 1 ? raw / 100 : raw;
    }
  }
  return impressions > 0 ? clicks / impressions : 0;
}

export function parseInsight(insights?: { data?: InsightRow[] }) {
  const row = insights?.data?.[0];
  if (!row) {
    return {
      spend: 0,
      impressions: 0,
      clicks: 0,
      reach: 0,
      frequency: 0,
      cpc: 0,
      cpm: 0,
      ctr: 0,
      leads: 0,
      conversions: 0,
      revenue: 0,
      linkClicks: 0,
      pageViews: 0,
      metaLeads: 0,
      formResponses: 0,
      costPerResult: 0,
      linkCpc: 0,
    };
  }

  const spend = row.spend ? parseFloat(row.spend) : 0;
  const impressions = row.impressions ? parseInt(row.impressions, 10) : 0;
  const clicks = row.clicks ? parseInt(row.clicks, 10) : 0;
  const reach = row.reach ? parseInt(row.reach, 10) : 0;
  const frequency = row.frequency ? parseFloat(row.frequency) : 0;
  const cpc = row.cpc ? parseFloat(row.cpc) : clicks > 0 ? spend / clicks : 0;
  const cpm = row.cpm ? parseFloat(row.cpm) : 0;
  const ctr = normalizeCtr(row.ctr, clicks, impressions);

  const { purchases: conversions, revenue } = extractMetaPurchaseMetrics(
    row.actions,
    row.action_values
  );
  const engagement = extractMetaEngagementMetrics({
    ...row,
    spend: row.spend,
  });
  const respondi = extractRespondiFormResponses(row);
  const metaLeads = engagement.metaLeads;
  const formResponses = respondi.count;

  return {
    spend,
    impressions,
    clicks,
    reach,
    frequency,
    cpc,
    cpm,
    ctr,
    leads: metaLeads,
    conversions,
    revenue,
    linkClicks: engagement.linkClicks,
    pageViews: engagement.pageViews,
    metaLeads,
    formResponses,
    costPerResult: engagement.costPerResult,
    linkCpc: engagement.linkCpc,
  };
}

export type MetaDatePreset =
  | "today"
  | "yesterday"
  | "last_7d"
  | "last_14d"
  | "last_28d"
  | "last_30d"
  | "last_90d"
  | "this_month"
  | "maximum";

/** Insights da conta só das campanhas ATIVAS (igual filtro do Gerenciador). */
export async function fetchActiveAccountInsights(
  config: MetaConfig,
  datePreset: MetaDatePreset
) {
  const accountId = config.adAccountId.startsWith("act_")
    ? config.adAccountId
    : `act_${config.adAccountId}`;

  const url =
    `${META_API}/${accountId}/insights?date_preset=${datePreset}` +
    `&fields=${INSIGHTS_FIELDS}` +
    `&filtering=${encodeURIComponent(ACTIVE_CAMPAIGNS_FILTER)}` +
    `&access_token=${config.accessToken}`;

  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Meta insights ativas (${datePreset}): ${res.status} - ${err}`);
  }
  const json = (await res.json()) as { data: InsightRow[] };
  return parseInsight(json);
}

export async function fetchAccountInsights(
  config: MetaConfig,
  datePreset: "today" | "yesterday" | "last_7d"
) {
  return fetchActiveAccountInsights(config, datePreset);
}

export async function fetchMetaCampaigns(config: MetaConfig) {
  const datePreset = getMetaInsightsDatePreset();
  const accountId = config.adAccountId.startsWith("act_")
    ? config.adAccountId
    : `act_${config.adAccountId}`;

  const fields = [
    "id",
    "name",
    "status",
    "effective_status",
    "objective",
    "daily_budget",
    `insights.date_preset(${datePreset}){${INSIGHTS_FIELDS}}`,
  ].join(",");

  const url = `${META_API}/${accountId}/campaigns?fields=${fields}&effective_status=["ACTIVE"]&access_token=${config.accessToken}&limit=100`;
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Meta API: ${res.status} - ${err}`);
  }
  return res.json() as Promise<{ data: MetaCampaignRow[] }>;
}

export async function fetchCampaignInsights(
  config: MetaConfig,
  campaignId: string,
  datePreset: "today" | "yesterday"
) {
  const fields = INSIGHTS_FIELDS;
  const url = `${META_API}/${campaignId}/insights?date_preset=${datePreset}&fields=${fields}&access_token=${config.accessToken}`;
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) return parseInsight();
  const json = (await res.json()) as { data: InsightRow[] };
  return parseInsight(json);
}

export async function fetchMetaAds(config: MetaConfig, campaignId: string) {
  const datePreset = getMetaInsightsDatePreset();
  const fields = [
    "id",
    "name",
    "status",
    "creative{thumbnail_url,body,title,call_to_action_type,object_type,effective_object_story_id}",
    `insights.date_preset(${datePreset}){${INSIGHTS_FIELDS}}`,
  ].join(",");

  const url = `${META_API}/${campaignId}/ads?fields=${fields}&access_token=${config.accessToken}&limit=100`;
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Meta Ads API: ${res.status} - ${err}`);
  }
  return res.json() as Promise<{ data: MetaAdRow[] }>;
}

export async function fetchMetaAdSets(config: MetaConfig, campaignId: string) {
  const fields = "id,name,status,targeting";
  const url = `${META_API}/${campaignId}/adsets?fields=${fields}&access_token=${config.accessToken}&limit=20`;
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) return { data: [] as MetaAdSetRow[] };
  return res.json() as Promise<{ data: MetaAdSetRow[] }>;
}

export function summarizeTargeting(targeting?: Record<string, unknown>) {
  if (!targeting) return { age: "—", audience: "—" };
  const ageMin = targeting.age_min as number | undefined;
  const ageMax = targeting.age_max as number | undefined;
  const age =
    ageMin != null && ageMax != null ? `${ageMin}-${ageMax} anos` : "—";

  const geo = targeting.geo_locations as { countries?: string[] } | undefined;
  const countries = geo?.countries?.join(", ") ?? "";
  const flexible = targeting.flexible_spec as unknown[] | undefined;
  const audience =
    countries ||
    (flexible?.length ? `Interesses (${flexible.length})` : "Amplo");

  return { age, audience };
}

export const parseMetaSpend = (insights?: { data?: InsightRow[] }) =>
  parseInsight(insights).spend;
