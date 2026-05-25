import { NextResponse } from "next/server";
import {
  type RespondiWebhookPayload,
  upsertLeadFromRespondi,
} from "@/lib/respondi";

function verifyRespondiSecret(request: Request): boolean {
  const secret = process.env.RESPONDI_WEBHOOK_SECRET?.trim();
  if (!secret) return true;
  const header =
    request.headers.get("x-respondi-secret") ??
    request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  return header === secret;
}

export async function POST(request: Request) {
  if (!verifyRespondiSecret(request)) {
    return NextResponse.json({ ok: false, message: "Não autorizado" }, { status: 401 });
  }

  let body: RespondiWebhookPayload;
  try {
    body = (await request.json()) as RespondiWebhookPayload;
  } catch {
    return NextResponse.json({ ok: false, message: "JSON inválido" }, { status: 400 });
  }

  try {
    const { id, created } = await upsertLeadFromRespondi(body);
    return NextResponse.json({
      ok: true,
      leadId: id,
      created,
      message: created ? "Lead Respondi criado" : "Lead Respondi atualizado",
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Erro ao salvar lead";
    return NextResponse.json({ ok: false, message }, { status: 400 });
  }
}
