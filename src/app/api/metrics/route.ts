import { NextResponse } from "next/server";
import { calculateDashboardMetrics } from "@/lib/metrics";

export async function GET() {
  const metrics = await calculateDashboardMetrics();
  return NextResponse.json(metrics);
}
