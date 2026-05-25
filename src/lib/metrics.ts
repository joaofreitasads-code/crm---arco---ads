import { prisma } from "@/lib/db";
import { ACTIVE_CAMPAIGN_WHERE } from "@/lib/campaign-filters";

export type DashboardMetrics = {
  investimentoTotal: number;
  roas: number;
  roi: number;
  cpl: number;
  cpa: number;
  cac: number;
  ticketMedio: number;
  lucroLiquido: number;
  leadsGerados: number;
  conversaoLead: number;
  conversaoVendas: number;
  agendamentos: number;
  comparecimento: number;
  receita: number;
  vendas: number;
};

export async function calculateDashboardMetrics(): Promise<DashboardMetrics> {
  const campaigns = await prisma.campaign.findMany({
    where: ACTIVE_CAMPAIGN_WHERE,
  });
  const campaignIds = campaigns.map((c) => c.id);
  const leads =
    campaignIds.length > 0
      ? await prisma.lead.findMany({
          where: { campaignId: { in: campaignIds } },
        })
      : [];

  const investimentoTotal = campaigns.reduce((s, c) => s + c.spend, 0);
  const receitaCampanhas = campaigns.reduce((s, c) => s + c.revenue, 0);
  const receitaVendas = leads
    .filter((l) => l.saleClosed && l.saleValue)
    .reduce((s, l) => s + (l.saleValue ?? 0), 0);
  const receita = Math.max(receitaCampanhas, receitaVendas);

  const leadsGerados = leads.length;
  const qualificados = leads.filter(
    (l) => l.status !== "NEW" && l.status !== "LOST"
  ).length;
  const agendamentos = leads.filter((l) => l.appointmentAt).length;
  const compareceram = leads.filter((l) => l.showedUp).length;
  const vendas = leads.filter((l) => l.saleClosed).length;

  const conversaoLead = leadsGerados > 0 ? qualificados / leadsGerados : 0;
  const conversaoVendas = leadsGerados > 0 ? vendas / leadsGerados : 0;
  const comparecimento = agendamentos > 0 ? compareceram / agendamentos : 0;

  const cpl = leadsGerados > 0 ? investimentoTotal / leadsGerados : 0;
  const cpa = vendas > 0 ? investimentoTotal / vendas : 0;
  const cac = vendas > 0 ? investimentoTotal / vendas : 0;
  const ticketMedio = vendas > 0 ? receita / vendas : 0;
  const lucroLiquido = receita - investimentoTotal;
  const roas = investimentoTotal > 0 ? receita / investimentoTotal : 0;
  const roi =
    investimentoTotal > 0
      ? (receita - investimentoTotal) / investimentoTotal
      : 0;

  return {
    investimentoTotal,
    roas,
    roi,
    cpl,
    cpa,
    cac,
    ticketMedio,
    lucroLiquido,
    leadsGerados,
    conversaoLead,
    conversaoVendas,
    agendamentos,
    comparecimento,
    receita,
    vendas,
  };
}

export type CreativeClassification = {
  winners: Awaited<ReturnType<typeof classifyCreatives>>["winners"];
  losers: Awaited<ReturnType<typeof classifyCreatives>>["losers"];
};

export async function classifyCreatives() {
  const creatives = await prisma.creative.findMany({
    where: { campaign: ACTIVE_CAMPAIGN_WHERE },
    include: { campaign: true },
    orderBy: { spend: "desc" },
  });

  if (creatives.length === 0) {
    return { winners: [], losers: [], advanced: null };
  }

  const avgCtr =
    creatives.reduce((s, c) => s + c.ctr, 0) / creatives.length || 0.01;
  const avgCpl =
    creatives.reduce((s, c) => s + c.cpl, 0) / creatives.length || 1;
  const avgRetention =
    creatives.reduce((s, c) => s + c.retention3s, 0) / creatives.length || 0;
  const avgRoas =
    creatives.reduce((s, c) => s + c.roas, 0) / creatives.length || 0;
  const avgCpc =
    creatives.reduce((s, c) => s + c.cpc, 0) / creatives.length || 0.01;

  const winners = creatives.filter(
    (c) =>
      c.ctr >= avgCtr &&
      (c.cpl <= avgCpl || c.cpl === 0) &&
      c.retention3s >= avgRetention &&
      c.roas >= avgRoas
  );

  const losers = creatives.filter(
    (c) =>
      c.ctr < avgCtr * 0.7 ||
      c.frequency > 3.5 ||
      c.cpc > avgCpc * 1.5 ||
      c.retention3s < avgRetention * 0.7
  );

  const topByRoas = [...creatives].sort((a, b) => b.roas - a.roas)[0];
  const topByCtr = [...creatives].sort((a, b) => b.ctr - a.ctr)[0];
  const topByRetention = [...creatives].sort(
    (a, b) => b.retention3s - a.retention3s
  )[0];
  const lowestCpl = [...creatives]
    .filter((c) => c.cpl > 0)
    .sort((a, b) => a.cpl - b.cpl)[0];
  const lowestCpc = [...creatives]
    .filter((c) => c.cpc > 0)
    .sort((a, b) => a.cpc - b.cpc)[0];

  const maisLucrativo = [...creatives]
    .filter((c) => c.spend >= 5)
    .sort((a, b) => b.revenue - b.spend - (a.revenue - a.spend))[0];
  const melhorVideo = [...creatives]
    .filter(
      (c) =>
        c.spend >= 5 &&
        ((c.copyType ?? "").toUpperCase().includes("VIDEO") ||
          c.retention3s > 0)
    )
    .sort((a, b) => b.retention3s - a.retention3s)[0];
  const melhorCopy = topByCtr;
  const melhorCta = [...creatives]
    .filter((c) => c.spend >= 5 && c.cta)
    .sort((a, b) => b.roas - a.roas)[0];
  const maiorFreq = [...creatives]
    .filter((c) => c.spend >= 5)
    .sort((a, b) => b.frequency - a.frequency)[0];

  const advanced = {
    thumbnailVencedora: topByCtr?.thumbnailUrl ?? null,
    primeiros3Segundos: topByRetention?.first3SecHook ?? topByRetention?.hookText,
    tipoCopyVencedor: melhorCopy?.copyType ?? topByRoas?.copyType,
    duracaoIdeal: median(
      creatives.filter((c) => c.durationSec).map((c) => c.durationSec!)
    ),
    anguloVencedor: topByRoas?.angle,
    emocaoVencedora: topByRoas?.emotion,
    dorVencedora: topByRoas?.painPoint,
    ctaVencedor: melhorCta?.cta ?? topByRoas?.cta,
    melhorHook: topByCtr?.hookText,
    melhorVideo,
    melhorCopy,
    melhorCta,
    maisLucrativo,
    maiorFreq,
    maiorCtr: topByCtr,
    menorCpl: lowestCpl,
    melhorRetencao: topByRetention,
    maiorRoas: topByRoas,
    menorCpc: lowestCpc,
  };

  await Promise.all(
    creatives.map((c) =>
      prisma.creative.update({
        where: { id: c.id },
        data: {
          isWinner: winners.some((w) => w.id === c.id)
            ? true
            : losers.some((l) => l.id === c.id)
              ? false
              : null,
        },
      })
    )
  );

  return { winners, losers, advanced };
}

function median(nums: number[]): number | null {
  if (nums.length === 0) return null;
  const sorted = [...nums].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}
