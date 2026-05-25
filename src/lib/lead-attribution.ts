export type LeadAttributionInput = {
  source: string | null;
  platform: string | null;
  utmSource: string | null;
  utmMedium: string | null;
  utmCampaign: string | null;
  utmContent: string | null;
  metaCampaignId: string | null;
  metaAdId: string | null;
  campaignId: string | null;
  campaign?: { id: string; name: string; metaCampaignId?: string | null } | null;
  creativeId: string | null;
  notes?: string | null;
  creative?: {
    id: string;
    name: string;
    metaAdId: string;
    adSet?: { name: string } | null;
  } | null;
};

export type LeadAttribution = {
  campaignName: string;
  campaignId: string | null;
  adSetName: string | null;
  adName: string;
  creativeId: string | null;
  platformLabel: string | null;
  sourceLabel: string;
  isFullyTracked: boolean;
  trackingNote: string | null;
};

const SOURCE_LABELS: Record<string, string> = {
  respondi: "Respondi (formulário)",
  meta_lead_form: "Formulário Lead Ads",
  meta_web: "Site (formulário externo)",
  meta_insights: "Métricas do anúncio",
  meta_ads: "Meta Ads",
  api: "API / Webhook",
  manual: "Cadastro manual",
  organic: "Orgânico",
};

function platformLabel(platform: string | null): string | null {
  if (!platform) return null;
  if (platform === "ig") return "Instagram";
  if (platform === "fb") return "Facebook";
  if (platform === "meta") return "Meta";
  if (platform === "respondi") return "Respondi";
  return platform;
}

export function getLeadAttribution(lead: LeadAttributionInput): LeadAttribution {
  const campaignName =
    lead.campaign?.name ??
    lead.utmCampaign ??
    (lead.metaCampaignId
      ? `Campanha Meta · ${lead.metaCampaignId.slice(-8)}`
      : "Campanha não identificada");

  const adName =
    lead.creative?.name ??
    lead.utmContent ??
    (lead.metaAdId ? `Anúncio Meta · ${lead.metaAdId.slice(-8)}` : "Anúncio não identificado");

  const hasCampaign =
    !!lead.campaignId || !!lead.campaign?.name || !!lead.utmCampaign || !!lead.metaCampaignId;
  const hasAd =
    !!lead.creativeId || !!lead.creative?.name || !!lead.utmContent || !!lead.metaAdId;

  const isFullyTracked = hasCampaign && hasAd;

  let trackingNote: string | null = null;
  if (!hasCampaign && !hasAd) {
    trackingNote = "Vincule campanha e anúncio no cadastro ou sincronize o Meta.";
  } else if (!hasAd) {
    trackingNote = "Anúncio não vinculado — sincronize criativos ou edite o lead.";
  } else if (!hasCampaign) {
    trackingNote = "Campanha não vinculada — rode sync do Meta Ads.";
  } else if (lead.source === "meta_web") {
    trackingNote =
      lead.notes ??
      "Lead contabilizado pelo pixel — conecte form.arcohof.com ao webhook /api/leads para nome e e-mail.";
  } else if (lead.source === "respondi") {
    trackingNote = lead.notes ?? "Resposta ao formulário Respondi (RespondiConversion).";
  } else if (lead.source === "meta_insights") {
    trackingNote = "Lead estimado pelas métricas (sem nome/e-mail do formulário).";
  }

  return {
    campaignName,
    campaignId: lead.campaignId ?? lead.campaign?.id ?? null,
    adSetName: lead.creative?.adSet?.name ?? null,
    adName,
    creativeId: lead.creativeId ?? lead.creative?.id ?? null,
    platformLabel: platformLabel(lead.platform),
    sourceLabel:
      (lead.source && SOURCE_LABELS[lead.source]) ||
      (lead.utmSource ? `UTM · ${lead.utmSource}` : "Origem desconhecida"),
    isFullyTracked,
    trackingNote,
  };
}
