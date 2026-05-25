import { NextResponse } from "next/server";
import { importLeadsFromAdMetrics } from "@/lib/meta-leads";
import { relinkOrphanLeads } from "@/lib/relink-leads";

export async function POST() {
  try {
    const created = await importLeadsFromAdMetrics();
    await relinkOrphanLeads();
    return NextResponse.json({ ok: true, created });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Erro ao importar";
    return NextResponse.json({ ok: false, message }, { status: 500 });
  }
}
