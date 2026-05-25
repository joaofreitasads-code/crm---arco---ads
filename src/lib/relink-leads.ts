import { prisma } from "@/lib/db";

/** Reassocia leads órfãos após sync de campanhas/criativos. */
export async function relinkOrphanLeads(): Promise<number> {
  let updated = 0;

  const missingCampaign = await prisma.lead.findMany({
    where: {
      campaignId: null,
      metaCampaignId: { not: null },
    },
    select: { id: true, metaCampaignId: true, utmCampaign: true },
  });

  for (const lead of missingCampaign) {
    if (!lead.metaCampaignId) continue;
    const camp = await prisma.campaign.findUnique({
      where: { metaCampaignId: lead.metaCampaignId },
      select: { id: true, name: true },
    });
    if (!camp) continue;
    await prisma.lead.update({
      where: { id: lead.id },
      data: {
        campaignId: camp.id,
        utmCampaign: lead.utmCampaign ?? camp.name,
      },
    });
    updated++;
  }

  const missingCreative = await prisma.lead.findMany({
    where: {
      creativeId: null,
      metaAdId: { not: null },
    },
    select: {
      id: true,
      metaAdId: true,
      utmContent: true,
      campaignId: true,
    },
  });

  for (const lead of missingCreative) {
    if (!lead.metaAdId) continue;
    const creative = await prisma.creative.findUnique({
      where: { metaAdId: lead.metaAdId },
      select: { id: true, name: true, campaignId: true },
    });
    if (!creative) continue;
    await prisma.lead.update({
      where: { id: lead.id },
      data: {
        creativeId: creative.id,
        utmContent: lead.utmContent ?? creative.name,
        campaignId: lead.campaignId ?? creative.campaignId,
      },
    });
    updated++;
  }

  return updated;
}
