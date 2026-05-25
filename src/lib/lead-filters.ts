/** Leads reais no CRM — exclui placeholders gerados só a partir das métricas Meta. */
export const CRM_LEAD_WHERE = {
  NOT: { source: "meta_insights" as const },
};

export function leadsForCampaigns(campaignIds: string[]) {
  if (campaignIds.length === 0) {
    return { campaignId: { in: [] as string[] }, ...CRM_LEAD_WHERE };
  }
  return {
    campaignId: { in: campaignIds },
    ...CRM_LEAD_WHERE,
  };
}
