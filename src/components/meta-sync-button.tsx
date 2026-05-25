"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw, Loader2 } from "lucide-react";
import {
  fetchMetaSyncStatus,
  formatSyncTime,
  runMetaSync,
} from "@/lib/meta-sync-client";

export function MetaSyncButton({ minimal = false }: { minimal?: boolean }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [lastSync, setLastSync] = useState<string | null>(null);
  const [configured, setConfigured] = useState(true);
  const [periodLabel, setPeriodLabel] = useState<string | null>(null);

  const loadStatus = useCallback(async () => {
    const status = await fetchMetaSyncStatus();
    setConfigured(status.configured);
    setLastSync(formatSyncTime(status.syncedAt));
    setPeriodLabel(status.insightsPeriodLabel ?? null);
  }, []);

  useEffect(() => {
    void loadStatus();
  }, [loadStatus]);

  async function sync() {
    setLoading(true);
    setResult(null);
    try {
      const data = await runMetaSync({ force: true });
      if (data.ok) {
        if (data.skipped) {
          setResult(data.message ?? "Sync já em andamento ou dados recentes");
        } else {
          const leadsPart =
            typeof data.leads === "number" ? ` · ${data.leads} leads` : "";
          setResult(
            `${data.campaigns ?? 0} campanhas · ${data.ads ?? 0} anúncios${leadsPart} · Gerenciador Meta`
          );
          setLastSync(formatSyncTime(data.syncedAt ?? new Date().toISOString()));
          router.refresh();
        }
      } else {
        setResult(data.message ?? "Erro na sincronização");
      }
    } catch {
      setResult("API indisponível");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className={minimal ? undefined : "text-right"}>
      <button
        type="button"
        onClick={sync}
        disabled={loading || !configured}
        title={
          !configured
            ? "Configure META_ACCESS_TOKEN e META_AD_ACCOUNT_ID no .env"
            : undefined
        }
        className="inline-flex items-center gap-2 rounded-lg bg-arco px-4 py-2.5 text-sm font-semibold text-white hover:bg-arco-dark disabled:opacity-50"
      >
        {loading ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <RefreshCw className="h-4 w-4" />
        )}
        Atualizar do Meta Ads
      </button>
      {!minimal && (
        <>
          <p className="mt-2 text-xs text-violet-200/60">
            Igual ao Gerenciador
            {periodLabel ? ` · período: ${periodLabel}` : ""} · clique para atualizar
          </p>
          {lastSync && (
            <p className="mt-0.5 text-xs text-violet-200/45">
              Última sync: {lastSync}
            </p>
          )}
          {!configured && (
            <p className="mt-1 text-xs text-amber-300">
              Configure META_ACCESS_TOKEN e META_AD_ACCOUNT_ID no .env
            </p>
          )}
          {result && (
            <p className="mt-1 text-sm text-arco-light/90">{result}</p>
          )}
        </>
      )}
    </div>
  );
}
