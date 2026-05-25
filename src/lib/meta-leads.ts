import { prisma } from "@/lib/db";
import { ACTIVE_CAMPAIGN_WHERE } from "@/lib/campaign-filters";
import type { MetaConfig } from "@/lib/meta-ads";
const META_API = "https://graph.facebook.com/v21.0";

export type MetaLeadgenForm = {
  id: string;
  name: string;
  leads_count?: number;
};

export type MetaLeadRow = {
  id: string;
  created_time: string;
  ad_id?: string;
  ad_name?: string;
  campaign_id?: string;
  campaign_name?: string;
  platform?: string;
  form_id?: string;
  field_data?: Array<{ name: string; values: string[] }>;
};

export type LeadsSyncResult = {
  count: number;
  status: "ok" | "no_permission" | "no_pages" | "no_data" | "error";
  message: string;
};

export type MetaPageWithToken = {
  id: string;
  name: string;
  accessToken: string;
};

function accountPath(config: MetaConfig) {
  return config.adAccountId.startsWith("act_")
    ? config.adAccountId
    : `act_${config.adAccountId}`;
}

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`${res.status} - ${err}`);
  }
  return res.json() as Promise<T>;
}

export async function checkMetaLeadsPermissions(
  config: MetaConfig
): Promise<{ canReadLeads: boolean; detail: string }> {
  try {
    const json = await fetchJson<{
      permissions?: { data?: Array<{ permission: string; status: string }> };
    }>(
      `${META_API}/me?fields=permissions&access_token=${config.accessToken}`
    );
    const granted =
      json.permissions?.data
        ?.filter((p) => p.status === "granted")
        .map((p) => p.permission) ?? [];

    const hasLeadsRetrieval = granted.includes("leads_retrieval");
    const hasPageAds = granted.includes("pages_manage_ads");

    if (hasLeadsRetrieval && hasPageAds) {
      return { canReadLeads: true, detail: "Permissões de leads OK" };
    }

    if (hasLeadsRetrieval && !hasPageAds) {
      return {
        canReadLeads: false,
        detail:
          "Falta pages_manage_ads — marque também pages_manage_ads ao gerar o token.",
      };
    }

    return {
      canReadLeads: false,
      detail:
        "Token precisa de leads_retrieval e pages_manage_ads com acesso às Páginas dos anúncios.",
    };
  } catch {
    return { canReadLeads: false, detail: "Não foi possível verificar permissões." };
  }
}

export async function discoverPages(
  config: MetaConfig
): Promise<MetaPageWithToken[]> {
  const pages: MetaPageWithToken[] = [];
  const act = accountPath(config);

  const endpoints = [
    `${META_API}/${act}/promote_pages?fields=id,name,access_token&limit=50`,
    `${META_API}/me/accounts?fields=id,name,access_token&limit=50`,
  ];

  for (const base of endpoints) {
    try {
      const json = await fetchJson<{
        data?: Array<{ id: string; name: string; access_token?: string }>;
      }>(`${base}&access_token=${config.accessToken}`);
      for (const p of json.data ?? []) {
        if (pages.some((x) => x.id === p.id)) continue;
        const pageToken = p.access_token?.trim();
        if (!pageToken) continue;
        pages.push({ id: p.id, name: p.name, accessToken: pageToken });
      }
    } catch {
      /* próximo */
    }
  }

  return pages;
}

export async function fetchLeadgenFormsForPage(
  pageId: string,
  pageAccessToken: string
): Promise<MetaLeadgenForm[]> {
  const url = `${META_API}/${pageId}/leadgen_forms?fields=id,name,leads_count,status&limit=50&access_token=${pageAccessToken}`;
  const json = await fetchJson<{ data: MetaLeadgenForm[] }>(url);
  return json.data ?? [];
}

export async function fetchFormLeads(
  formId: string,
  pageAccessToken: string
): Promise<MetaLeadRow[]> {
  const fields = [
    "id",
    "created_time",
    "ad_id",
    "ad_name",
    "campaign_id",
    "campaign_name",
    "platform",
    "form_id",
    "field_data",
  ].join(",");

  type LeadsPage = { data?: MetaLeadRow[]; paging?: { next?: string } };

  const all: MetaLeadRow[] = [];
  let nextUrl: string | null =
    `${META_API}/${formId}/leads?fields=${fields}&limit=100&access_token=${pageAccessToken}`;

  while (nextUrl) {
    const page: LeadsPage = await fetchJson<LeadsPage>(nextUrl);
    all.push(...(page.data ?? []));
    nextUrl = page.paging?.next ?? null;
  }

  return all;
}

export async function fetchAdLeads(
  adId: string,
  accessToken: string
): Promise<MetaLeadRow[]> {
  const fields =
    "id,created_time,ad_id,ad_name,campaign_id,campaign_name,platform,field_data";
  const url = `${META_API}/${adId}/leads?fields=${fields}&limit=100&access_token=${accessToken}`;
  const json = await fetchJson<{ data?: MetaLeadRow[] }>(url);
  return json.data ?? [];
}

export function parseLeadFieldData(
  fieldData?: Array<{ name: string; values: string[] }>
) {
  const map = new Map<string, string>();
  for (const f of fieldData ?? []) {
    const key = f.name.toLowerCase().replace(/\s+/g, "_");
    const val = f.values?.[0]?.trim();
    if (val) map.set(key, val);
  }

  const pick = (...keys: string[]) => {
    for (const k of keys) {
      const v = map.get(k);
      if (v) return v;
    }
    return undefined;
  };

  const first = pick("first_name", "nome");
  const last = pick("last_name", "sobrenome");
  const full =
    pick("full_name", "nome_completo", "name") ??
    [first, last].filter(Boolean).join(" ").trim();

  return {
    name: full || "Lead sem nome",
    email: pick("email", "e-mail", "e_mail"),
    phone: pick("phone_number", "phone", "telefone", "whatsapp", "celular"),
  };
}

async function upsertMetaLeadRow(row: MetaLeadRow): Promise<boolean> {
  const { name, email, phone } = parseLeadFieldData(row.field_data);

  let campaignId: string | undefined;
  let creativeId: string | undefined;

  if (row.campaign_id) {
    const camp = await prisma.campaign.findUnique({
      where: { metaCampaignId: row.campaign_id },
    });
    campaignId = camp?.id;
  }

  if (row.ad_id) {
    const creative = await prisma.creative.findUnique({
      where: { metaAdId: row.ad_id },
    });
    creativeId = creative?.id;
    if (!campaignId && creative) campaignId = creative.campaignId;
  }

  await prisma.lead.upsert({
    where: { metaLeadId: row.id },
    create: {
      metaLeadId: row.id,
      name,
      email: email ?? null,
      phone: phone ?? null,
      source: "meta_lead_form",
      platform: row.platform ?? null,
      metaCampaignId: row.campaign_id ?? null,
      metaAdId: row.ad_id ?? null,
      utmCampaign: row.campaign_name ?? null,
      utmContent: row.ad_name ?? null,
      campaignId: campaignId ?? null,
      creativeId: creativeId ?? null,
      createdAt: new Date(row.created_time),
    },
    update: {
      name,
      email: email ?? null,
      phone: phone ?? null,
      platform: row.platform ?? null,
      metaCampaignId: row.campaign_id ?? null,
      metaAdId: row.ad_id ?? null,
      utmCampaign: row.campaign_name ?? null,
      utmContent: row.ad_name ?? null,
      campaignId: campaignId ?? null,
      creativeId: creativeId ?? null,
    },
  });

  return true;
}

async function syncFormLeadsFromPages(
  pages: MetaPageWithToken[]
): Promise<{ synced: number; formsFound: number; pageNotes: string[] }> {
  let synced = 0;
  let formsFound = 0;
  const pageNotes: string[] = [];

  for (const page of pages) {
    let forms: MetaLeadgenForm[] = [];
    try {
      forms = await fetchLeadgenFormsForPage(page.id, page.accessToken);
      formsFound += forms.length;
    } catch (e) {
      const msg = e instanceof Error ? e.message : "";
      if (msg.includes("insufficient privileges")) {
        pageNotes.push(`${page.name}: sem permissão de admin na Página`);
      }
      continue;
    }

    for (const form of forms) {
      let rows: MetaLeadRow[] = [];
      try {
        rows = await fetchFormLeads(form.id, page.accessToken);
      } catch {
        continue;
      }

      for (const row of rows) {
        await upsertMetaLeadRow(row);
        synced++;
      }
    }
  }

  return { synced, formsFound, pageNotes };
}

async function syncAdLeadsWithPageTokens(
  pages: MetaPageWithToken[]
): Promise<number> {
  const pageTokens = new Map(pages.map((p) => [p.id, p.accessToken]));
  const creatives = await prisma.creative.findMany({
    where: { campaign: ACTIVE_CAMPAIGN_WHERE, leadsCount: { gt: 0 } },
    select: { metaAdId: true, metaPageId: true },
  });

  let synced = 0;
  for (const cr of creatives) {
    const token =
      (cr.metaPageId && pageTokens.get(cr.metaPageId)) || null;
    if (!token) continue;
    try {
      const rows = await fetchAdLeads(cr.metaAdId, token);
      for (const row of rows) {
        await upsertMetaLeadRow(row);
        synced++;
      }
    } catch {
      /* anúncio pode ser lead de site, não formulário Meta */
    }
  }
  return synced;
}

/** Importa leads reais dos formulários Lead Ads (todas as páginas da conta). */
export async function syncMetaLeads(config: MetaConfig): Promise<LeadsSyncResult> {
  const { canReadLeads, detail } = await checkMetaLeadsPermissions(config);

  const pages = await discoverPages(config);
  const { synced: fromForms, formsFound, pageNotes } =
    await syncFormLeadsFromPages(pages);

  let synced = fromForms;
  if (synced === 0) {
    synced += await syncAdLeadsWithPageTokens(pages);
  }

  if (synced > 0) {
    return {
      count: synced,
      status: "ok",
      message: `${synced} lead(s) importado(s) do Meta (formulário)`,
    };
  }

  if (!canReadLeads) {
    return { count: 0, status: "no_permission", message: detail };
  }

  if (pages.length === 0) {
    return {
      count: 0,
      status: "no_pages",
      message:
        "Nenhuma Página com token. No login do token, marque as Páginas dos anúncios (Arco, Marco Lopes, etc.).",
    };
  }

  const webCreatives = await prisma.creative.findMany({
    where: {
      campaign: ACTIVE_CAMPAIGN_WHERE,
      leadDestinationUrl: { not: null },
      leadsCount: { gt: 0 },
    },
    select: { leadDestinationUrl: true, name: true },
    take: 3,
  });

  if (webCreatives.length > 0) {
    const urls = [...new Set(webCreatives.map((c) => c.leadDestinationUrl!))];
    const hint = urls.join(", ");
    const notes =
      pageNotes.length > 0 ? ` ${pageNotes.join("; ")}.` : "";
    return {
      count: 0,
      status: "no_data",
      message:
        `Leads da campanha vão para o site (${hint}), não para formulário nativo do Meta. ` +
        `Conecte o site ao CRM via POST /api/leads (veja Meta Ads → webhook).` +
        notes,
    };
  }

  if (formsFound === 0) {
    return {
      count: 0,
      status: "no_data",
      message:
        `Nenhum lead em formulários Lead Ads nas ${pages.length} página(s). ` +
        (pageNotes.length ? pageNotes.join("; ") : "Use importar métricas ou webhook do site."),
    };
  }

  return {
    count: 0,
    status: "no_data",
    message: "Formulários encontrados, mas sem leads novos para importar.",
  };
}

/** Leads reportados nas métricas (site/pixel) — campanha e anúncio vinculados. */
export async function importLeadsFromAdMetrics(): Promise<number> {
  const creatives = await prisma.creative.findMany({
    where: { campaign: ACTIVE_CAMPAIGN_WHERE, leadsCount: { gt: 0 } },
    include: { campaign: { select: { id: true, name: true, metaCampaignId: true } } },
  });

  let created = 0;

  for (const cr of creatives) {
    const source = cr.leadDestinationUrl ? "meta_web" : "meta_insights";
    const existing = await prisma.lead.count({
      where: { creativeId: cr.id, source },
    });
    if (existing >= cr.leadsCount) continue;

    const landingNote = cr.leadDestinationUrl
      ? `Lead captado no site: ${cr.leadDestinationUrl}`
      : null;

    for (let i = existing + 1; i <= cr.leadsCount; i++) {
      const metaLeadId = `${source}_${cr.metaAdId}_${i}`;

      await prisma.lead.create({
        data: {
          metaLeadId,
          name: cr.leadDestinationUrl
            ? `Lead site #${i}`
            : `Lead Meta #${i}`,
          source,
          platform: "meta",
          metaCampaignId: cr.campaign.metaCampaignId,
          metaAdId: cr.metaAdId,
          utmCampaign: cr.campaign.name,
          utmContent: cr.name,
          campaignId: cr.campaign.id,
          creativeId: cr.id,
          notes: landingNote,
        },
      });
      created++;
    }
  }

  return created;
}

export async function countPendingMetricLeads(): Promise<number> {
  const creatives = await prisma.creative.findMany({
    where: { campaign: ACTIVE_CAMPAIGN_WHERE, leadsCount: { gt: 0 } },
    select: { id: true, leadsCount: true, leadDestinationUrl: true },
  });

  if (creatives.length === 0) return 0;

  const imported = await prisma.lead.groupBy({
    by: ["creativeId", "source"],
    where: {
      creativeId: { in: creatives.map((c) => c.id) },
      source: { in: ["meta_insights", "meta_web"] },
    },
    _count: true,
  });

  const countMap = new Map<string, number>();
  for (const row of imported) {
    const key = row.creativeId!;
    countMap.set(key, (countMap.get(key) ?? 0) + row._count);
  }

  return creatives.reduce((sum, cr) => {
    const have = countMap.get(cr.id) ?? 0;
    return sum + Math.max(0, cr.leadsCount - have);
  }, 0);
}
