type LeadForDisplay = {
  source: string | null;
  platform: string | null;
  utmSource: string | null;
  utmMedium: string | null;
  utmCampaign: string | null;
};

const SOURCE_LABELS: Record<string, string> = {
  respondi: "Respondi · Formulário",
  meta_lead_form: "Formulário Meta (Lead Ads)",
  meta_web: "Lead do site (pixel Meta)",
  meta_insights: "Meta Ads (métricas)",
  meta_ads: "Meta Ads",
  api: "API / Webhook",
  manual: "Cadastro manual",
  organic: "Orgânico",
};

export function formatLeadOrigin(lead: LeadForDisplay): string {
  if (lead.source && SOURCE_LABELS[lead.source]) {
    const base = SOURCE_LABELS[lead.source];
    if (lead.platform) {
      const p =
        lead.platform === "ig"
          ? "Instagram"
          : lead.platform === "fb"
            ? "Facebook"
            : lead.platform;
      return `${base} · ${p}`;
    }
    return base;
  }

  if (lead.utmSource) {
    const parts = [lead.utmSource, lead.utmMedium].filter(Boolean);
    return `UTM · ${parts.join(" / ")}`;
  }

  if (lead.source) return lead.source;
  return "Não rastreado";
}

export function formatCampaignName(
  campaignName: string | null | undefined,
  utmCampaign: string | null | undefined,
  metaCampaignId: string | null | undefined
): string {
  if (campaignName) return campaignName;
  if (utmCampaign) return utmCampaign;
  if (metaCampaignId) return `Campanha Meta #${metaCampaignId.slice(-8)}`;
  return "—";
}

export function formatCreativeName(
  creativeName: string | null | undefined,
  utmContent: string | null | undefined,
  metaAdId: string | null | undefined
): string {
  if (creativeName) return creativeName;
  if (utmContent) return utmContent;
  if (metaAdId) return `Anúncio #${metaAdId.slice(-8)}`;
  return "—";
}
