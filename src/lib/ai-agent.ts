import { buildDashboard } from "@/lib/dashboard-data";
import {
  analyzeAllCampaigns,
  type CampaignRecommendation,
} from "@/lib/campaign-analysis";

export type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

export type AgentContext = {
  syncedAt: string | null;
  targets: {
    roas: number;
    cpa: number;
    maxFrequency: number;
  };
  account: {
    roas: number;
    investimento7d: number;
    faturamento: number;
    lucro: number;
    leads: number;
    cpl: number;
    ctr: number;
  };
  recommendations: CampaignRecommendation[];
  campaigns: Array<{
    name: string;
    objective: string | null;
    spend: number;
    roas: number;
    cpa: number;
    cpl: number;
    ctr: number;
    frequency: number;
    lucro: number;
    leads: number;
    vendas: number;
  }>;
};

export async function buildAgentContext(): Promise<AgentContext> {
  const dashboard = await buildDashboard();
  const recommendations = analyzeAllCampaigns(dashboard.campaigns);

  const roasKpi = dashboard.kpis.find((k) => k.key === "roas");
  const spendKpi = dashboard.kpis.find((k) => k.key === "spend_7d");
  const leadsKpi = dashboard.kpis.find((k) => k.key === "leads");
  const cplKpi = dashboard.kpis.find((k) => k.key === "cpl");
  const ctrKpi = dashboard.kpis.find((k) => k.key === "ctr");

  const parseNum = (s: string) =>
    parseFloat(s.replace(/[^\d,.-]/g, "").replace(",", ".")) || 0;

  return {
    syncedAt: dashboard.syncedAt?.toISOString() ?? null,
    targets: {
      roas: parseFloat(process.env.TARGET_ROAS ?? "2"),
      cpa: parseFloat(process.env.TARGET_CPA ?? "150"),
      maxFrequency: parseFloat(process.env.MAX_FREQUENCY ?? "3.5"),
    },
    account: {
      roas: parseNum(roasKpi?.value ?? "0"),
      investimento7d: parseNum(spendKpi?.value ?? "0"),
      faturamento: dashboard.campaigns.reduce((s, c) => s + c.metrics.revenue, 0),
      lucro:
        dashboard.campaigns.reduce((s, c) => s + c.metrics.revenue, 0) -
        parseNum(spendKpi?.value ?? "0"),
      leads: parseNum(leadsKpi?.value ?? "0"),
      cpl: parseNum(cplKpi?.value ?? "0"),
      ctr: parseNum(ctrKpi?.value ?? "0") / 100,
    },
    recommendations,
    campaigns: dashboard.campaigns.map((c) => ({
      name: c.name,
      objective: c.objective,
      spend: c.metrics.spend,
      roas: c.metrics.roas,
      cpa: c.metrics.cpa,
      cpl: c.metrics.cpl,
      ctr: c.metrics.ctr,
      frequency: c.metrics.frequency,
      lucro: c.metrics.lucro,
      leads: c.metrics.leads,
      vendas: c.metrics.vendas,
    })),
  };
}

function formatRecommendationsSummary(recs: CampaignRecommendation[]): string {
  const manter = recs.filter((r) => r.action === "manter");
  const pausar = recs.filter((r) => r.action === "pausar");
  const observar = recs.filter((r) => r.action === "observar");

  const block = (title: string, items: CampaignRecommendation[]) => {
    if (items.length === 0) return `${title}: nenhuma\n`;
    return (
      `${title} (${items.length}):\n` +
      items
        .map(
          (r) =>
            `• ${r.campaignName} — ROAS ${r.metrics.roas.toFixed(2)}x, gasto R$ ${r.metrics.spend.toFixed(0)}, lucro R$ ${r.metrics.lucro.toFixed(0)}. ${r.reasons[0]}`
        )
        .join("\n") +
      "\n"
    );
  };

  return (
    block("MANTER", manter) +
    block("PAUSAR", pausar) +
    block("OBSERVAR", observar)
  );
}

function answerWithRules(
  question: string,
  context: AgentContext
): string {
  const q = question.toLowerCase();
  const summary = formatRecommendationsSummary(context.recommendations);

  if (q.includes("pausar") || q.includes("desligar") || q.includes("parar")) {
    const pausar = context.recommendations.filter((r) => r.action === "pausar");
    if (pausar.length === 0) {
      return "Com os dados atuais, nenhuma campanha ativa pede pausa imediata. Mesmo assim, monitore ROAS e CPA diariamente.\n\n" + summary;
    }
    return (
      "Campanhas que eu recomendaria **pausar** agora:\n\n" +
      pausar
        .map(
          (r) =>
            `**${r.campaignName}** (${r.confidence} confiança)\n- ${r.reasons.join("\n- ")}`
        )
        .join("\n\n") +
      "\n\n" +
      summary
    );
  }

  if (q.includes("manter") || q.includes("continuar") || q.includes("escalar")) {
    const manter = context.recommendations.filter((r) => r.action === "manter");
    if (manter.length === 0) {
      return "Nenhuma campanha está com sinal forte de 'manter e escalar'. Revise as em observação.\n\n" + summary;
    }
    return (
      "Campanhas para **manter** (e possivelmente escalar):\n\n" +
      manter
        .map(
          (r) =>
            `**${r.campaignName}** — ROAS ${r.metrics.roas.toFixed(2)}x, lucro R$ ${r.metrics.lucro.toFixed(0)}\n- ${r.reasons.join("\n- ")}`
        )
        .join("\n\n") +
      "\n\n" +
      summary
    );
  }

  return (
    `Análise das campanhas ativas (dados Meta + CRM, sync: ${context.syncedAt ? new Date(context.syncedAt).toLocaleString("pt-BR") : "sem data"}):\n\n` +
    summary +
    "\nFaça perguntas como: \"quais pausar?\", \"quais manter?\" ou \"por que a campanha X está ruim?\""
  );
}

async function answerWithOpenAI(
  question: string,
  messages: ChatMessage[],
  context: AgentContext
): Promise<string> {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) throw new Error("OPENAI_API_KEY não configurada");

  const systemPrompt = `Você é o agente de performance do CRM ARCO ADS (Meta Ads).
Responda em português do Brasil, de forma clara e direta.
Use APENAS os dados JSON abaixo (campanhas ativas, últimos 7 dias).
Metas do cliente: ROAS >= ${context.targets.roas}x, CPA <= R$ ${context.targets.cpa}, frequência máxima ~${context.targets.maxFrequency}.

Para cada recomendação de campanha, classifique mentalmente como:
- MANTER: ROAS e lucro bons
- PAUSAR: prejuízo, ROAS muito baixo, saturação
- OBSERVAR: pouco gasto ou sinais mistos

Não invente campanhas. Se faltar dado, diga isso.
Dados:
${JSON.stringify(context, null, 2)}`;

  const apiMessages = [
    { role: "system" as const, content: systemPrompt },
    ...messages.slice(-8).map((m) => ({
      role: m.role as "user" | "assistant",
      content: m.content,
    })),
    { role: "user" as const, content: question },
  ];

  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL ?? "gpt-4o-mini",
      messages: apiMessages,
      temperature: 0.3,
      max_tokens: 1200,
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`OpenAI: ${res.status} ${err.slice(0, 200)}`);
  }

  const json = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  return (
    json.choices?.[0]?.message?.content?.trim() ??
    "Não consegui gerar uma resposta."
  );
}

export async function askAgent(
  question: string,
  history: ChatMessage[] = []
): Promise<{ reply: string; mode: "openai" | "rules"; recommendations: CampaignRecommendation[] }> {
  const context = await buildAgentContext();
  const hasOpenAI = !!process.env.OPENAI_API_KEY?.trim();

  if (hasOpenAI) {
    try {
      const reply = await answerWithOpenAI(question, history, context);
      return { reply, mode: "openai", recommendations: context.recommendations };
    } catch (err) {
      console.error("[agent] OpenAI:", err);
      const reply =
        answerWithRules(question, context) +
        "\n\n_(Modo automático: OPENAI indisponível, use OPENAI_API_KEY no .env para respostas mais ricas.)_";
      return { reply, mode: "rules", recommendations: context.recommendations };
    }
  }

  return {
    reply: answerWithRules(question, context),
    mode: "rules",
    recommendations: context.recommendations,
  };
}
