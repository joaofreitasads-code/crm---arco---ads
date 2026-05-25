import { prisma } from "@/lib/db";
import { ACTIVE_CAMPAIGN_WHERE } from "@/lib/campaign-filters";
import { formatCurrency, formatPercent } from "@/lib/utils";
import type { Creative, Campaign } from "@/generated/prisma/client";

type CreativeWithCampaign = Creative & { campaign: Campaign };

export type HighlightCard = {
  key: string;
  title: string;
  creativeId: string | null;
  creativeName: string;
  campaignName: string;
  metric: string;
  detail: string | null;
  thumbnailUrl: string | null;
};

export type CreativeHighlightsPayload = {
  melhorVideo: HighlightCard | null;
  melhorCopy: HighlightCard | null;
  melhorCta: HighlightCard | null;
  maisLucrativo: HighlightCard | null;
};

const MIN_SPEND = 5;

function isVideoCreative(c: Creative): boolean {
  const type = (c.copyType ?? "").toUpperCase();
  return (
    type.includes("VIDEO") ||
    (c.durationSec != null && c.durationSec > 0) ||
    c.retention3s > 0 ||
    c.retention50 > 0
  );
}

function pickBest(
  items: CreativeWithCampaign[],
  score: (c: CreativeWithCampaign) => number,
  filter?: (c: CreativeWithCampaign) => boolean
): CreativeWithCampaign | null {
  const pool = items.filter(
    (c) => c.spend >= MIN_SPEND && (!filter || filter(c))
  );
  if (pool.length === 0) return null;
  return pool.reduce((best, c) => (score(c) > score(best) ? c : best));
}

function card(
  key: string,
  title: string,
  c: CreativeWithCampaign,
  metric: string,
  detail: string | null
): HighlightCard {
  return {
    key,
    title,
    creativeId: c.id,
    creativeName: c.name,
    campaignName: c.campaign.name,
    metric,
    detail,
    thumbnailUrl: c.thumbnailUrl,
  };
}

export async function buildCreativeHighlights(): Promise<CreativeHighlightsPayload> {
  const creatives = await prisma.creative.findMany({
    where: {
      campaign: ACTIVE_CAMPAIGN_WHERE,
      spend: { gte: MIN_SPEND },
    },
    include: { campaign: { select: { name: true } } },
    orderBy: { spend: "desc" },
    take: 60,
  });

  if (creatives.length === 0) {
    return {
      melhorVideo: null,
      melhorCopy: null,
      melhorCta: null,
      maisLucrativo: null,
    };
  }

  const melhorVideoCr = pickBest(
    creatives,
    (c) => c.retention3s * 0.6 + c.retention50 * 0.4 + (c.ctr || 0) * 0.1,
    isVideoCreative
  );
  const melhorVideoFallback = pickBest(creatives, (c) => c.retention3s);
  const videoCr = melhorVideoCr ?? melhorVideoFallback;

  const melhorCopyCr = pickBest(
    creatives,
    (c) => c.ctr,
    (c) => !!(c.copyText?.trim() || c.hookText?.trim())
  );

  const melhorCtaCr = pickBest(
    creatives,
    (c) => c.roas * 0.5 + c.ctr * 100,
    (c) => !!c.cta?.trim()
  );

  const maisLucrativoCr = pickBest(creatives, (c) => c.revenue - c.spend);

  return {
    melhorVideo: videoCr
      ? card(
          "video",
          "Melhor vídeo",
          videoCr,
          formatPercent(videoCr.retention3s),
          videoCr.first3SecHook ??
            videoCr.hookText ??
            (videoCr.durationSec ? `${videoCr.durationSec}s` : null)
        )
      : null,
    melhorCopy: melhorCopyCr
      ? card(
          "copy",
          "Melhor copy",
          melhorCopyCr,
          formatPercent(melhorCopyCr.ctr),
          melhorCopyCr.copyText?.slice(0, 120) ?? melhorCopyCr.hookText
        )
      : null,
    melhorCta: melhorCtaCr
      ? card(
          "cta",
          "Melhor CTA",
          melhorCtaCr,
          melhorCtaCr.cta ?? "—",
          `ROAS ${melhorCtaCr.roas.toFixed(2)}x · CTR ${formatPercent(melhorCtaCr.ctr)}`
        )
      : null,
    maisLucrativo: maisLucrativoCr
      ? card(
          "lucro",
          "Criativo mais lucrativo",
          maisLucrativoCr,
          formatCurrency(maisLucrativoCr.revenue - maisLucrativoCr.spend),
          `Receita ${formatCurrency(maisLucrativoCr.revenue)} · Gasto ${formatCurrency(maisLucrativoCr.spend)} · ROAS ${maisLucrativoCr.roas.toFixed(2)}x`
        )
      : null,
  };
}
