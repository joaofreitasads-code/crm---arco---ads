import type { DashboardPayload } from "@/lib/dashboard-data";
import { buildDashboard } from "@/lib/dashboard-data";

const TTL_MS = 45_000;

let cached: { payload: DashboardPayload; expiresAt: number } | null = null;
let inflight: Promise<DashboardPayload> | null = null;

export async function getDashboardData(): Promise<DashboardPayload> {
  const now = Date.now();
  if (cached && cached.expiresAt > now) {
    return cached.payload;
  }

  if (!inflight) {
    inflight = buildDashboard()
      .then((payload) => {
        cached = { payload, expiresAt: Date.now() + TTL_MS };
        return payload;
      })
      .finally(() => {
        inflight = null;
      });
  }

  return inflight;
}

export function invalidateDashboardCache() {
  cached = null;
  inflight = null;
}
