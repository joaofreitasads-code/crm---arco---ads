import { NextResponse } from "next/server";
import {
  type RespondiWebhookPayload,
  syncRespondiBulk,
} from "@/lib/respondi";

/** Importa respostas Respondi em lote (export JSON / histórico do formulário). */
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, message: "JSON inválido" }, { status: 400 });
  }

  let payloads: RespondiWebhookPayload[] = [];

  if (Array.isArray(body)) {
    payloads = body as RespondiWebhookPayload[];
  } else if (body && typeof body === "object") {
    const obj = body as { responses?: RespondiWebhookPayload[]; data?: RespondiWebhookPayload[] };
    if (Array.isArray(obj.responses)) payloads = obj.responses;
    else if (Array.isArray(obj.data)) payloads = obj.data;
    else if ("respondent" in obj) payloads = [obj as RespondiWebhookPayload];
  }

  if (payloads.length === 0) {
    return NextResponse.json(
      {
        ok: false,
        message:
          "Envie um array de payloads Respondi ou um único objeto com form + respondent",
      },
      { status: 400 }
    );
  }

  const result = await syncRespondiBulk(payloads);

  return NextResponse.json({
    ok: true,
    ...result,
    total: payloads.length,
    message: `${result.imported} novo(s), ${result.updated} atualizado(s)`,
  });
}
