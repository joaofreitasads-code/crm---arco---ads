import { NextResponse } from "next/server";
import { classifyCreatives } from "@/lib/metrics";
import { prisma } from "@/lib/db";

export async function GET() {
  const [classification, all] = await Promise.all([
    classifyCreatives(),
    prisma.creative.findMany({
      include: { campaign: { select: { name: true } } },
      orderBy: { roas: "desc" },
    }),
  ]);

  return NextResponse.json({ ...classification, creatives: all });
}
