import { NextResponse } from "next/server";
import { buildAgentContext } from "@/lib/ai-agent";

export async function GET() {
  try {
    const context = await buildAgentContext();
    const hasOpenAI = !!process.env.OPENAI_API_KEY?.trim();

    return NextResponse.json({
      ok: true,
      syncedAt: context.syncedAt,
      hasOpenAI,
      recommendations: context.recommendations,
      targets: context.targets,
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Erro ao carregar contexto";
    return NextResponse.json({ ok: false, message }, { status: 500 });
  }
}
