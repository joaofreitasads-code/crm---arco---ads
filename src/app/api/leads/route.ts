import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { z } from "zod";

export async function GET() {
  const leads = await prisma.lead.findMany({
    include: {
      campaign: { select: { name: true } },
      creative: { select: { name: true, metaAdId: true } },
    },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json(leads);
}

const leadSchema = z.object({
  name: z.string().min(2),
  email: z.string().email().optional(),
  phone: z.string().optional(),
  utmSource: z.string().optional(),
  utmMedium: z.string().optional(),
  utmCampaign: z.string().optional(),
  utmContent: z.string().optional(),
  metaCampaignId: z.string().optional(),
  metaAdId: z.string().optional(),
  campaignId: z.string().optional(),
  creativeId: z.string().optional(),
  source: z.string().optional(),
  platform: z.string().optional(),
});

export async function POST(request: Request) {
  const body = await request.json();

  if (body && typeof body === "object" && "respondent" in body) {
    const { upsertLeadFromRespondi } = await import("@/lib/respondi");
    try {
      const { id, created } = await upsertLeadFromRespondi(
        body as import("@/lib/respondi").RespondiWebhookPayload
      );
      const lead = await prisma.lead.findUnique({
        where: { id },
        include: {
          campaign: { select: { name: true } },
          creative: { select: { name: true } },
        },
      });
      return NextResponse.json(lead, { status: created ? 201 : 200 });
    } catch (err) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "Payload Respondi inválido" },
        { status: 400 }
      );
    }
  }

  const parsed = leadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  let campaignId = parsed.data.campaignId;
  let creativeId = parsed.data.creativeId;

  if (parsed.data.metaCampaignId && !campaignId) {
    const camp = await prisma.campaign.findUnique({
      where: { metaCampaignId: parsed.data.metaCampaignId },
    });
    campaignId = camp?.id;
  }

  if (parsed.data.metaAdId && !creativeId) {
    const creative = await prisma.creative.findUnique({
      where: { metaAdId: parsed.data.metaAdId },
      include: { campaign: { select: { id: true, name: true } } },
    });
    creativeId = creative?.id;
    if (creative && !campaignId) campaignId = creative.campaign.id;
  }

  let utmCampaign = parsed.data.utmCampaign;
  let utmContent = parsed.data.utmContent;
  let metaCampaignId = parsed.data.metaCampaignId;
  let metaAdId = parsed.data.metaAdId;

  if (campaignId && !utmCampaign) {
    const camp = await prisma.campaign.findUnique({
      where: { id: campaignId },
      select: { name: true, metaCampaignId: true },
    });
    utmCampaign = camp?.name ?? undefined;
    if (!metaCampaignId && camp?.metaCampaignId) {
      metaCampaignId = camp.metaCampaignId;
    }
  }
  if (creativeId && !utmContent) {
    const cr = await prisma.creative.findUnique({
      where: { id: creativeId },
      select: { name: true, metaAdId: true },
    });
    utmContent = cr?.name ?? undefined;
    if (!metaAdId && cr?.metaAdId) {
      metaAdId = cr.metaAdId;
    }
  }

  const lead = await prisma.lead.create({
    data: {
      ...parsed.data,
      campaignId,
      creativeId,
      utmCampaign: utmCampaign ?? null,
      utmContent: utmContent ?? null,
      metaCampaignId: metaCampaignId ?? null,
      metaAdId: metaAdId ?? null,
      source: parsed.data.source ?? "api",
      platform: parsed.data.platform ?? null,
    },
    include: {
      campaign: { select: { name: true } },
      creative: { select: { name: true } },
    },
  });

  if (creativeId) {
    await prisma.creative.update({
      where: { id: creativeId },
      data: { leadsCount: { increment: 1 } },
    });
  }

  return NextResponse.json(lead, { status: 201 });
}
