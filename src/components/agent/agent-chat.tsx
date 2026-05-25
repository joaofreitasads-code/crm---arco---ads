"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Bot, Loader2, Send, PauseCircle, PlayCircle, Eye } from "lucide-react";
import type { CampaignRecommendation } from "@/lib/campaign-analysis";

type Message = { role: "user" | "assistant"; content: string };

const QUICK_PROMPTS = [
  "Quais campanhas devo pausar agora?",
  "Quais campanhas devo manter ou escalar?",
  "Me dê um resumo geral da conta",
];

const actionStyles = {
  manter: {
    icon: PlayCircle,
    label: "Manter",
    className: "border-emerald-500/40 bg-emerald-500/10 text-emerald-300",
  },
  pausar: {
    icon: PauseCircle,
    label: "Pausar",
    className: "border-red-500/40 bg-red-500/10 text-red-300",
  },
  observar: {
    icon: Eye,
    label: "Observar",
    className: "border-amber-500/40 bg-amber-500/10 text-amber-200",
  },
};

export function AgentChat() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [recommendations, setRecommendations] = useState<CampaignRecommendation[]>([]);
  const [mode, setMode] = useState<"openai" | "rules" | null>(null);
  const [hasOpenAI, setHasOpenAI] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  const loadContext = useCallback(async () => {
    const res = await fetch("/api/agent/context", { cache: "no-store" });
    const data = await res.json();
    if (data.ok) {
      setRecommendations(data.recommendations ?? []);
      setHasOpenAI(!!data.hasOpenAI);
      if (messages.length === 0) {
        setMessages([
          {
            role: "assistant",
            content: buildWelcome(data.recommendations ?? [], data.hasOpenAI),
          },
        ]);
      }
    }
  }, [messages.length]);

  useEffect(() => {
    void loadContext();
  }, [loadContext]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  async function send(text: string) {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    const userMsg: Message = { role: "user", content: trimmed };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/agent/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: trimmed,
          history: messages.filter((m) => m.role === "user" || m.role === "assistant"),
        }),
      });
      const data = await res.json();
      if (!data.ok) {
        setMessages((prev) => [
          ...prev,
          { role: "assistant", content: data.message ?? "Erro ao processar." },
        ]);
        return;
      }
      setMode(data.mode);
      if (data.recommendations) setRecommendations(data.recommendations);
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: data.reply },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: "Falha de conexão. Tente novamente." },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
      <aside className="space-y-3">
        <h2 className="text-sm font-semibold text-white">Recomendações</h2>
        <p className="text-xs text-violet-200/60">
          Baseado nas métricas atuais (Meta 7d + CRM). Confirme no Gerenciador antes de pausar.
        </p>
        <div className="max-h-[520px] space-y-2 overflow-y-auto pr-1">
          {recommendations.length === 0 ? (
            <p className="text-sm text-violet-200/50">
              Sincronize o Meta Ads no dashboard primeiro.
            </p>
          ) : (
            recommendations.map((r) => (
              <RecommendationCard key={r.campaignId} rec={r} />
            ))
          )}
        </div>
        <p className="text-[11px] text-violet-300/50">
          Modo: {hasOpenAI ? "IA OpenAI + regras" : "Regras automáticas (adicione OPENAI_API_KEY)"}
          {mode ? ` · última resposta: ${mode}` : ""}
        </p>
      </aside>

      <div className="flex min-h-[560px] flex-col rounded-xl border border-arco/20 bg-arco-surface">
        <div className="flex-1 space-y-4 overflow-y-auto p-4">
          {messages.map((m, i) => (
            <div
              key={i}
              className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[85%] rounded-xl px-4 py-3 text-sm leading-relaxed ${
                  m.role === "user"
                    ? "bg-arco text-white"
                    : "bg-arco-surface-2 text-violet-100"
                }`}
              >
                {m.role === "assistant" && (
                  <Bot className="mb-1 inline h-4 w-4 text-arco-light" />
                )}
                <div className="whitespace-pre-wrap">{m.content}</div>
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex items-center gap-2 text-sm text-violet-300/70">
              <Loader2 className="h-4 w-4 animate-spin" />
              Analisando métricas…
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        <div className="border-t border-arco/20 p-3">
          <div className="mb-2 flex flex-wrap gap-2">
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => send(q)}
                disabled={loading}
                className="rounded-full border border-arco/30 bg-arco/10 px-3 py-1 text-xs text-violet-100 hover:bg-arco/20 disabled:opacity-50"
              >
                {q}
              </button>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void send(input);
            }}
            className="flex gap-2"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Pergunte sobre ROAS, CPA, qual pausar…"
              className="flex-1 rounded-lg border border-arco/25 bg-[#14082a] px-3 py-2.5 text-sm text-white placeholder:text-violet-300/40"
              disabled={loading}
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="flex items-center gap-2 rounded-lg bg-arco px-4 py-2.5 text-sm font-semibold text-white hover:bg-arco-dark disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

function RecommendationCard({ rec }: { rec: CampaignRecommendation }) {
  const style = actionStyles[rec.action];
  const Icon = style.icon;
  return (
    <div className={`rounded-lg border px-3 py-2 ${style.className}`}>
      <div className="flex items-center gap-2">
        <Icon className="h-3.5 w-3.5 shrink-0" />
        <p className="truncate text-sm font-medium">{rec.campaignName}</p>
      </div>
      <p className="mt-1 text-xs opacity-90">
        {style.label} · ROAS {rec.metrics.roas.toFixed(2)}x · R$ {rec.metrics.spend.toFixed(0)}
      </p>
      <p className="mt-0.5 text-[11px] opacity-75">{rec.reasons[0]}</p>
    </div>
  );
}

function buildWelcome(recs: CampaignRecommendation[], hasOpenAI: boolean) {
  const pausar = recs.filter((r) => r.action === "pausar").length;
  const manter = recs.filter((r) => r.action === "manter").length;
  const observar = recs.filter((r) => r.action === "observar").length;

  return (
    `Olá! Sou o agente de performance do ARCO ADS.\n\n` +
    `Analisei suas campanhas ativas:\n` +
    `• **${manter}** para manter\n` +
    `• **${pausar}** para pausar\n` +
    `• **${observar}** para observar\n\n` +
    (hasOpenAI
      ? "Estou usando IA com os dados reais do seu CRM."
      : "Modo regras ativo — configure `OPENAI_API_KEY` no .env para respostas mais conversacionais.") +
    `\n\nPergunte o que quiser sobre métricas, ou use os atalhos abaixo.`
  );
}
