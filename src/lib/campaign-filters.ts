/** Apenas campanhas ativas vindas do Meta (IDs numéricos do Gerenciador). */
export const ACTIVE_CAMPAIGN_WHERE = {
  status: "ACTIVE" as const,
  NOT: { metaCampaignId: { startsWith: "camp_" } },
};

export function isActiveCampaignStatus(status?: string | null): boolean {
  if (!status) return false;
  return status.toUpperCase() === "ACTIVE";
}

/** IDs reais do Meta Ads são numéricos (ex: 120245629740920770). */
export function isRealMetaCampaignId(metaCampaignId: string): boolean {
  return /^\d+$/.test(metaCampaignId);
}
