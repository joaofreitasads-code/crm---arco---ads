"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Download, RefreshCw, Loader2, Link2, Copy, Check } from "lucide-react";
import { MetaSyncButton } from "@/components/meta-sync-button";
import { RespondiImportButton } from "@/components/leads/respondi-import-button";

export function LeadsToolbar({
  pendingMetricLeads,
  syncNote,
  respondiStats,
  webhookUrl,
}: {
  pendingMetricLeads: number;
  syncNote: string | null;
  respondiStats: {
    total: number;
    metaRespondiCount: number;
    campaignName: string;
  };
  webhookUrl: string;
}) {
  const router = useRouter();
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  async function importFromMetrics() {
    setImporting(true);
    setError(null);
    try {
      const res = await fetch("/api/leads/import-metrics", { method: "POST" });
      const data = await res.json();
      if (!data.ok) {
        setError(data.message ?? "Falha na importação");
        return;
      }
      router.refresh();
    } catch {
      setError("Erro de conexão");
    } finally {
      setImporting(false);
    }
  }

  async function copyWebhook() {
    try {
      await navigator.clipboard.writeText(webhookUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* ignore */
    }
  }

  const gap = Math.max(0, respondiStats.metaRespondiCount - respondiStats.total);

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-emerald-500/25 bg-gradient-to-r from-emerald-500/10 to-arco/5 px-5 py-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-emerald-200">
              Formulário Respondi · RespondiConversion
            </p>
            <p className="mt-1 text-xs leading-relaxed text-violet-200/65">
              Campanha <strong className="text-white">{respondiStats.campaignName}</strong> — no
              Meta há <strong className="text-white">{respondiStats.metaRespondiCount}</strong>{" "}
              respostas no período. No CRM:{" "}
              <strong className="text-white">{respondiStats.total}</strong> pessoas com dados
              completos do formulário.
              {gap > 0 && (
                <>
                  {" "}
                  Faltam importar <strong className="text-amber-200">{gap}</strong> (use webhook +
                  JSON histórico).
                </>
              )}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <a
              href="/leads?origem=respondi"
              className="rounded-lg bg-emerald-500/20 px-3 py-1.5 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/30"
            >
              Ver só Respondi
            </a>
            <a
              href="/leads"
              className="rounded-lg border border-arco/25 px-3 py-1.5 text-xs text-violet-200/80 hover:bg-arco/10"
            >
              Ver todos
            </a>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-arco/20 bg-arco-surface/50 px-4 py-3">
        <p className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-violet-300/55">
          <Link2 className="h-3.5 w-3.5" />
          Webhook Respondi (novas respostas automáticas)
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <code className="flex-1 break-all rounded-lg bg-[#14082a] px-3 py-2 text-xs text-cyan-200/90">
            {webhookUrl}
          </code>
          <button
            type="button"
            onClick={copyWebhook}
            className="inline-flex items-center gap-1.5 rounded-lg border border-arco/25 px-3 py-2 text-xs text-violet-100 hover:bg-arco/10"
          >
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? "Copiado" : "Copiar URL"}
          </button>
        </div>
        <p className="mt-2 text-[11px] leading-relaxed text-violet-400/50">
          No painel Respondi → Integrações → Webhook → cole esta URL. Cada nova resposta entra
          aqui automaticamente.
        </p>
      </div>

      <div className="flex flex-wrap items-start gap-3">
        <MetaSyncButton />
        <RespondiImportButton />
        {pendingMetricLeads > 0 && (
          <button
            type="button"
            onClick={importFromMetrics}
            disabled={importing}
            className="flex items-center gap-2 rounded-lg border border-arco/30 bg-arco-surface-2 px-4 py-2.5 text-sm font-medium text-violet-100 hover:bg-arco/10 disabled:opacity-50"
          >
            {importing ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            Importar {pendingMetricLeads} lead(s) das métricas
          </button>
        )}
      </div>

      {syncNote && (
        <p className="flex items-start gap-2 rounded-xl border border-amber-500/25 bg-amber-500/10 px-4 py-3 text-sm leading-relaxed text-amber-100/90">
          <RefreshCw className="mt-0.5 h-4 w-4 shrink-0" />
          {syncNote}
        </p>
      )}

      {error && (
        <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-200">
          {error}
        </p>
      )}
    </div>
  );
}
