import { NextResponse } from "next/server";
import { getMetaPerformanceReport } from "@/lib/meta-performance-report";

let reportInFlight = false;

export async function POST(request: Request) {
  if (reportInFlight) {
    return NextResponse.json(
      {
        ok: false,
        message: "Relatório já está sendo gerado. Aguarde alguns segundos.",
      },
      { status: 429 }
    );
  }

  const live = new URL(request.url).searchParams.get("live") !== "0";

  reportInFlight = true;
  try {
    const report = await getMetaPerformanceReport(live);
    return NextResponse.json({ ok: true, report });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Erro ao gerar relatório";
    return NextResponse.json({ ok: false, message }, { status: 500 });
  } finally {
    reportInFlight = false;
  }
}

export async function GET() {
  const report = await getMetaPerformanceReport(false);
  return NextResponse.json({ ok: true, report });
}
