import { NextResponse } from "next/server";
import { getMetaConfig } from "@/lib/meta-ads";

export async function GET() {
  const authSecret = process.env.AUTH_SECRET?.trim();
  const password =
    process.env.CRM_ACCESS_PASSWORDS?.trim() ||
    process.env.CRM_ACCESS_PASSWORD?.trim();
  const authEnabled =
    !!(authSecret && authSecret.length >= 16 && password);

  return NextResponse.json({
    database: !!process.env.DATABASE_URL?.trim(),
    meta: !!getMetaConfig(),
    openai: !!process.env.OPENAI_API_KEY?.trim(),
    auth: authEnabled,
    model: process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini",
    targets: {
      roas: process.env.TARGET_ROAS ?? "2",
      cpa: process.env.TARGET_CPA ?? "150",
      frequency: process.env.MAX_FREQUENCY ?? "3.5",
      cpm: process.env.MAX_CPM ?? "80",
    },
  });
}
