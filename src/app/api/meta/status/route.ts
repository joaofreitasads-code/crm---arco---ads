import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getMetaConfig } from "@/lib/meta-ads";
import { META_SYNC_INTERVAL_MS } from "@/lib/meta-sync-client";
import { isMetaSyncInProgress } from "@/lib/meta-sync-guard";
import {
  getMetaInsightsDatePreset,
  getMetaInsightsPeriodLabel,
} from "@/lib/meta-insights-config";

export async function GET() {
  const configured = !!getMetaConfig();
  const account = await prisma.accountMetrics.findUnique({
    where: { id: "main" },
  });

  const syncedAt = account?.syncedAt ?? null;
  const stale =
    !syncedAt ||
    Date.now() - syncedAt.getTime() > META_SYNC_INTERVAL_MS;

  return NextResponse.json({
    configured,
    syncedAt: syncedAt?.toISOString() ?? null,
    stale,
    intervalMinutes: META_SYNC_INTERVAL_MS / 60000,
    insightsDatePreset: getMetaInsightsDatePreset(),
    insightsPeriodLabel: getMetaInsightsPeriodLabel(),
    apiStatus: account?.apiStatus ?? "unknown",
    syncInProgress: isMetaSyncInProgress(),
  });
}
