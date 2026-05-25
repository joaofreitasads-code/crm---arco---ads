import type { MetaConfig } from "@/lib/meta-ads";
import type { MetaPageWithToken } from "@/lib/meta-leads";
import { prisma } from "@/lib/db";

const META_API = "https://graph.facebook.com/v21.0";

function parsePageIdFromStory(storyId?: string | null): string | null {
  if (!storyId) return null;
  const pageId = storyId.split("_")[0];
  return /^\d+$/.test(pageId) ? pageId : null;
}

async function fetchStoryLandingUrl(
  storyId: string,
  pageAccessToken: string
): Promise<string | null> {
  const url = `${META_API}/${storyId}?fields=call_to_action&access_token=${pageAccessToken}`;
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) return null;
  const json = (await res.json()) as {
    call_to_action?: { value?: { link?: string } };
  };
  const link = json.call_to_action?.value?.link?.trim();
  return link && link.startsWith("http") ? link : null;
}

/** Preenche página Meta e URL de destino (ex.: form.arcohof.com) em cada criativo. */
export async function enrichCreativeLeadDestinations(
  config: MetaConfig,
  pages: MetaPageWithToken[]
): Promise<number> {
  const pageTokens = new Map(pages.map((p) => [p.id, p.accessToken]));
  const creatives = await prisma.creative.findMany({
    where: { campaign: { status: "ACTIVE" } },
    select: { id: true, metaAdId: true, metaStoryId: true, metaPageId: true },
  });

  let updated = 0;

  for (const cr of creatives) {
    let storyId = cr.metaStoryId;
    let pageId = cr.metaPageId;

    if (!storyId) {
      try {
        const adUrl = `${META_API}/${cr.metaAdId}?fields=creative{effective_object_story_id,object_type}&access_token=${config.accessToken}`;
        const res = await fetch(adUrl, { cache: "no-store" });
        if (!res.ok) continue;
        const adJson = (await res.json()) as {
          creative?: { effective_object_story_id?: string };
        };
        storyId = adJson.creative?.effective_object_story_id ?? null;
        pageId = parsePageIdFromStory(storyId);
      } catch {
        continue;
      }
    }

    if (!storyId || !pageId) continue;

    const pageToken = pageTokens.get(pageId);
    if (!pageToken) continue;

    const landingUrl = await fetchStoryLandingUrl(storyId, pageToken);

    await prisma.creative.update({
      where: { id: cr.id },
      data: {
        metaStoryId: storyId,
        metaPageId: pageId,
        leadDestinationUrl: landingUrl,
        cta: landingUrl ? "SITE" : undefined,
      },
    });
    updated++;
  }

  return updated;
}

export function parsePageIdFromStoryId(storyId?: string | null) {
  return parsePageIdFromStory(storyId);
}
