import { prisma } from "@/lib/db";
import { ACTIVE_CAMPAIGN_WHERE } from "@/lib/campaign-filters";

export type RespondiWebhookPayload = {
  form?: {
    form_name?: string;
    form_id?: string;
  };
  respondent?: {
    date?: string;
    respondent_id?: string;
    score?: number;
    status?: string;
    respondent_utms?: {
      utm_source?: string;
      utm_medium?: string;
      utm_campaign?: string;
      utm_term?: string;
      utm_content?: string;
    };
    answers?: Record<string, string | number | boolean | null>;
    raw_answers?: Array<{
      question?: {
        question_title?: string;
        question_id?: string;
        question_type?: string;
      };
      answer?: unknown;
    }>;
  };
};

function normalizeKey(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/\s+/g, "_");
}

function formatAnswerValue(value: unknown): string {
  if (value == null) return "";
  if (Array.isArray(value)) return value.map(formatAnswerValue).join(", ");
  if (typeof value === "object") {
    const o = value as Record<string, unknown>;
    const parts = [
      o.street,
      o.number,
      o.neighborhood,
      o.city,
      o.state,
      o.cep,
      o.country,
    ]
      .filter(Boolean)
      .map(String);
    return parts.length > 0 ? parts.join(", ") : JSON.stringify(value);
  }
  return String(value).trim();
}

function pickFromAnswers(
  answers: Record<string, unknown>,
  patterns: RegExp[]
): string | undefined {
  for (const [key, raw] of Object.entries(answers)) {
    const nk = normalizeKey(key);
    if (patterns.some((p) => p.test(nk) || p.test(key))) {
      const v = formatAnswerValue(raw);
      if (v) return v;
    }
  }
  return undefined;
}

export function parseRespondiContact(answers: Record<string, unknown>) {
  const name =
    pickFromAnswers(answers, [
      /nome_completo/,
      /full_name/,
      /^nome$/,
      /name/,
      /seu_nome/,
    ]) ?? "Respondente sem nome";

  const email = pickFromAnswers(answers, [/e-?mail/, /email/, /correio/]);

  let phone = pickFromAnswers(answers, [
    /whatsapp/,
    /telefone/,
    /celular/,
    /phone/,
    /contato/,
  ]);
  if (phone) {
    phone = phone.replace(/[^\d+]/g, "");
    if (phone.length >= 10 && !phone.startsWith("+")) {
      phone = phone.startsWith("55") ? `+${phone}` : `+55${phone}`;
    }
  }

  return { name, email, phone };
}

function buildAnswersMap(payload: RespondiWebhookPayload): Record<string, unknown> {
  const map: Record<string, unknown> = { ...(payload.respondent?.answers ?? {}) };
  for (const raw of payload.respondent?.raw_answers ?? []) {
    const title = raw.question?.question_title?.trim();
    if (!title) continue;
    map[title] = raw.answer ?? "";
  }
  return map;
}

async function resolveAttribution(
  utms?: {
    utm_source?: string;
    utm_medium?: string;
    utm_campaign?: string;
    utm_term?: string;
    utm_content?: string;
  } | null
) {
  const defaultMetaCampaignId =
    process.env.RESPONDI_DEFAULT_META_CAMPAIGN_ID?.trim() || "120245629740920770";

  let campaignId: string | undefined;
  let creativeId: string | undefined;
  let metaCampaignId: string | undefined;
  let metaAdId: string | undefined;

  if (utms?.utm_campaign) {
    const byName = await prisma.campaign.findFirst({
      where: {
        ...ACTIVE_CAMPAIGN_WHERE,
        OR: [
          { name: { contains: utms.utm_campaign } },
          { metaCampaignId: utms.utm_campaign },
        ],
      },
    });
    if (byName) {
      campaignId = byName.id;
      metaCampaignId = byName.metaCampaignId;
    }
  }

  if (!campaignId && defaultMetaCampaignId) {
    const ed2 = await prisma.campaign.findUnique({
      where: { metaCampaignId: defaultMetaCampaignId },
    });
    if (ed2) {
      campaignId = ed2.id;
      metaCampaignId = ed2.metaCampaignId;
    }
  }

  if (utms?.utm_content && campaignId) {
    const cr = await prisma.creative.findFirst({
      where: {
        campaignId,
        OR: [
          { name: { contains: utms.utm_content } },
          { metaAdId: utms.utm_content },
        ],
      },
    });
    if (cr) {
      creativeId = cr.id;
      metaAdId = cr.metaAdId;
    }
  }

  return {
    campaignId,
    creativeId,
    metaCampaignId,
    metaAdId,
    utmSource: utms?.utm_source ?? "meta",
    utmMedium: utms?.utm_medium ?? "paid",
    utmCampaign: utms?.utm_campaign ?? null,
    utmContent: utms?.utm_content ?? null,
    utmTerm: utms?.utm_term ?? null,
  };
}

export async function upsertLeadFromRespondi(
  payload: RespondiWebhookPayload
): Promise<{ id: string; created: boolean }> {
  const respondent = payload.respondent;
  const respondentId = respondent?.respondent_id?.trim();
  if (!respondentId) {
    throw new Error("Payload Respondi sem respondent_id");
  }

  const answersMap = buildAnswersMap(payload);
  const { name, email, phone } = parseRespondiContact(answersMap);
  const utms = respondent?.respondent_utms;
  const attr = await resolveAttribution(utms);

  const createdAt = respondent?.date
    ? new Date(respondent.date.replace(" ", "T") + ":00")
    : new Date();

  const formSnapshot = {
    form: payload.form,
    respondent: {
      date: respondent?.date,
      respondent_id: respondentId,
      score: respondent?.score,
      status: respondent?.status,
      respondent_utms: utms,
      answers: respondent?.answers,
      raw_answers: respondent?.raw_answers,
    },
  };

  const data = {
    name,
    email: email ?? null,
    phone: phone ?? null,
    source: "respondi",
    platform: "respondi",
    status: "NEW" as const,
    respondiRespondentId: respondentId,
    respondiFormId: payload.form?.form_id ?? null,
    respondiFormName: payload.form?.form_name ?? null,
    respondiStatus: respondent?.status ?? null,
    respondiScore: respondent?.score ?? null,
    formAnswersJson: JSON.stringify(formSnapshot),
    notes: `Respondi · ${payload.form?.form_name ?? "Formulário"} · ${respondent?.status ?? "—"}`,
    metaCampaignId: attr.metaCampaignId ?? null,
    metaAdId: attr.metaAdId ?? null,
    campaignId: attr.campaignId ?? null,
    creativeId: attr.creativeId ?? null,
    utmSource: attr.utmSource,
    utmMedium: attr.utmMedium,
    utmCampaign: attr.utmCampaign,
    utmContent: attr.utmContent,
    utmTerm: attr.utmTerm,
    createdAt,
  };

  const existing = await prisma.lead.findUnique({
    where: { respondiRespondentId: respondentId },
  });

  if (existing) {
    const lead = await prisma.lead.update({
      where: { id: existing.id },
      data: {
        ...data,
        metaLeadId: existing.metaLeadId ?? `respondi_${respondentId}`,
      },
    });
    return { id: lead.id, created: false };
  }

  const lead = await prisma.lead.create({
    data: {
      ...data,
      metaLeadId: `respondi_${respondentId}`,
    },
  });

  if (attr.creativeId) {
    await prisma.creative.update({
      where: { id: attr.creativeId },
      data: { leadsCount: { increment: 1 } },
    });
  }

  return { id: lead.id, created: true };
}

export async function syncRespondiBulk(
  payloads: RespondiWebhookPayload[]
): Promise<{ imported: number; updated: number; errors: number }> {
  let imported = 0;
  let updated = 0;
  let errors = 0;

  for (const p of payloads) {
    try {
      const { created } = await upsertLeadFromRespondi(p);
      if (created) imported++;
      else updated++;
    } catch {
      errors++;
    }
  }

  return { imported, updated, errors };
}

export function parseFormAnswersJson(json: string | null | undefined): {
  answers: Array<{ question: string; answer: string }>;
  utms: Record<string, string>;
  status: string | null;
  score: number | null;
  formName: string | null;
} {
  if (!json) {
    return { answers: [], utms: {}, status: null, score: null, formName: null };
  }
  try {
    const data = JSON.parse(json) as {
      form?: { form_name?: string };
      respondent?: {
        answers?: Record<string, unknown>;
        raw_answers?: Array<{
          question?: { question_title?: string };
          answer?: unknown;
        }>;
        respondent_utms?: Record<string, string>;
        status?: string;
        score?: number;
      };
    };
    const answers: Array<{ question: string; answer: string }> = [];
    const map = buildAnswersMap({
      respondent: data.respondent as RespondiWebhookPayload["respondent"],
      form: data.form,
    });
    for (const [question, answer] of Object.entries(map)) {
      answers.push({ question, answer: formatAnswerValue(answer) });
    }
    return {
      answers,
      utms: data.respondent?.respondent_utms ?? {},
      status: data.respondent?.status ?? null,
      score: data.respondent?.score ?? null,
      formName: data.form?.form_name ?? null,
    };
  } catch {
    return { answers: [], utms: {}, status: null, score: null, formName: null };
  }
}

export async function getRespondiLeadsStats() {
  const [total, withPhone, withEmail, metaTarget] = await Promise.all([
    prisma.lead.count({ where: { source: "respondi" } }),
    prisma.lead.count({
      where: { source: "respondi", phone: { not: null } },
    }),
    prisma.lead.count({
      where: { source: "respondi", email: { not: null } },
    }),
    prisma.campaign.findFirst({
      where: {
        ...ACTIVE_CAMPAIGN_WHERE,
        objective: { contains: "LEAD" },
      },
      select: { conversions: true, name: true },
    }),
  ]);

  let completed = total;
  try {
    completed = await prisma.lead.count({
      where: { source: "respondi", respondiStatus: "completed" },
    });
  } catch {
    completed = total;
  }

  return {
    total,
    completed,
    withPhone,
    withEmail,
    metaRespondiCount: metaTarget?.conversions ?? 0,
    campaignName: metaTarget?.name ?? "Captação Leads",
  };
}
