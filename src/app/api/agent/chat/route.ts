import { NextResponse } from "next/server";
import { z } from "zod";
import { askAgent } from "@/lib/ai-agent";

const bodySchema = z.object({
  message: z.string().min(1).max(4000),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string(),
      })
    )
    .optional(),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = bodySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Mensagem inválida" }, { status: 400 });
    }

    const { reply, mode, recommendations } = await askAgent(
      parsed.data.message,
      parsed.data.history ?? []
    );

    return NextResponse.json({
      ok: true,
      reply,
      mode,
      recommendations,
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Erro no agente";
    return NextResponse.json({ ok: false, message }, { status: 500 });
  }
}
