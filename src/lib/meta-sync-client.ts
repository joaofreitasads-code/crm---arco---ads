/** Atualização automática — próximo do refresh do Gerenciador (~2 min com aba aberta). */
export const META_SYNC_INTERVAL_MS = 2 * 60 * 1000;
export const META_SYNC_INTERVAL_MINUTES = 2;

export type MetaSyncStatus = {
  configured: boolean;
  syncedAt: string | null;
  stale: boolean;
  intervalMinutes: number;
  insightsDatePreset?: string;
  insightsPeriodLabel?: string;
  apiStatus: string;
};

export type MetaSyncResult = {
  ok: boolean;
  skipped?: boolean;
  message?: string;
  campaigns?: number;
  ads?: number;
  leads?: number;
  syncedAt?: string;
  source?: string;
};

const OFFLINE_STATUS: MetaSyncStatus = {
  configured: false,
  syncedAt: null,
  stale: false,
  intervalMinutes: META_SYNC_INTERVAL_MINUTES,
  apiStatus: "offline",
};

export async function fetchMetaSyncStatus(): Promise<MetaSyncStatus> {
  try {
    const res = await fetch("/api/meta/status", { cache: "no-store" });
    if (!res.ok) return OFFLINE_STATUS;
    return res.json();
  } catch {
    return OFFLINE_STATUS;
  }
}

export async function runMetaSync(options?: { force?: boolean }): Promise<MetaSyncResult> {
  try {
    const qs = options?.force ? "?force=1" : "";
    const res = await fetch(`/api/meta/sync${qs}`, {
      method: "POST",
      cache: "no-store",
    });
    const data = (await res.json().catch(() => ({}))) as MetaSyncResult;
    if (!res.ok) {
      return {
        ok: false,
        message: data.message ?? `Erro na sincronização (${res.status})`,
      };
    }
    return data;
  } catch {
    return {
      ok: false,
      message: "Conexão indisponível. Verifique se o servidor está rodando.",
    };
  }
}

export function formatSyncTime(iso: string | null): string | null {
  if (!iso) return null;
  return new Date(iso).toLocaleString("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  });
}
