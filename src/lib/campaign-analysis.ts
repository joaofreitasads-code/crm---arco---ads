import type { CampaignDashboardRow } from "@/lib/dashboard-data";

export type CampaignAction = "manter" | "pausar" | "observar";

export type CampaignRecommendation = {
  campaignId: string;
  campaignName: string;
  action: CampaignAction;
  confidence: "alta" | "media" | "baixa";
  reasons: string[];
  metrics: {
    spend: number;
    revenue: number;
    roas: number;
    cpa: number;
    cpl: number;
    ctr: number;
    frequency: number;
    lucro: number;
    leads: number;
    vendas: number;
  };
};

function targets() {
  return {
    roas: parseFloat(process.env.TARGET_ROAS ?? "2"),
    cpa: parseFloat(process.env.TARGET_CPA ?? "150"),
    maxFrequency: parseFloat(process.env.MAX_FREQUENCY ?? "3.5"),
    maxCpm: parseFloat(process.env.MAX_CPM ?? "80"),
  };
}

export function analyzeCampaign(row: CampaignDashboardRow): CampaignRecommendation {
  const m = row.metrics;
  const t = targets();
  const reasons: string[] = [];
  let action: CampaignAction = "observar";
  let confidence: CampaignRecommendation["confidence"] = "media";

  const spend = m.spend;
  const roas = m.roas;
  const lucro = m.lucro;
  const cpa = m.cpa;
  const ctr = m.ctr;
  const freq = m.frequency;
  const leads = m.leads;
  const vendas = m.vendas;

  if (spend < 25) {
    action = "observar";
    confidence = "baixa";
    reasons.push("Gasto ainda baixo nos últimos 7 dias — fase de aprendizado ou pouco volume.");
    return buildRec(row, action, confidence, reasons);
  }

  if (roas >= t.roas && lucro > 0) {
    action = "manter";
    confidence = "alta";
    reasons.push(`ROAS ${roas.toFixed(2)}x acima da meta ${t.roas}x com lucro positivo.`);
    if (cpa > 0 && cpa <= t.cpa) reasons.push(`CPA ${formatBRL(cpa)} dentro da meta.`);
    return buildRec(row, action, confidence, reasons);
  }

  if (lucro < 0 && spend > 40) {
    action = "pausar";
    confidence = "alta";
    reasons.push(`Lucro negativo (${formatBRL(lucro)}) com gasto de ${formatBRL(spend)} em 7 dias.`);
    if (roas < 1) reasons.push(`ROAS ${roas.toFixed(2)}x abaixo de 1 — não paga o investimento.`);
    return buildRec(row, action, confidence, reasons);
  }

  if (roas < 0.85 && spend > 50) {
    action = "pausar";
    confidence = "alta";
    reasons.push(`ROAS muito baixo (${roas.toFixed(2)}x) para o gasto atual.`);
    return buildRec(row, action, confidence, reasons);
  }

  if (cpa > t.cpa * 1.35 && vendas > 0) {
    action = "pausar";
    confidence = "media";
    reasons.push(`CPA ${formatBRL(cpa)} acima da meta de ${formatBRL(t.cpa)}.`);
    return buildRec(row, action, confidence, reasons);
  }

  if (freq >= t.maxFrequency && ctr < 0.01 && spend > 40) {
    action = "pausar";
    confidence = "media";
    reasons.push(`Frequência alta (${freq.toFixed(1)}) com CTR fraco — possível saturação.`);
    return buildRec(row, action, confidence, reasons);
  }

  if (roas >= 1.2 && roas < t.roas) {
    action = "observar";
    confidence = "media";
    reasons.push(`ROAS ${roas.toFixed(2)}x positivo, mas ainda abaixo da meta ${t.roas}x — otimizar antes de escalar.`);
    return buildRec(row, action, confidence, reasons);
  }

  if (leads > 0 && vendas === 0 && spend > 60) {
    action = "observar";
    confidence = "media";
    reasons.push("Há leads no CRM mas sem vendas fechadas — revisar funil antes de pausar.");
    return buildRec(row, action, confidence, reasons);
  }

  if (roas >= 1 && lucro >= 0) {
    action = "manter";
    confidence = "media";
    reasons.push("Resultado equilibrado — manter e monitorar evolução do ROAS.");
    return buildRec(row, action, confidence, reasons);
  }

  action = "observar";
  confidence = "baixa";
  reasons.push("Dados insuficientes ou mistos — aguardar mais volume ou ajustar criativo.");
  return buildRec(row, action, confidence, reasons);
}

function buildRec(
  row: CampaignDashboardRow,
  action: CampaignAction,
  confidence: CampaignRecommendation["confidence"],
  reasons: string[]
): CampaignRecommendation {
  const m = row.metrics;
  return {
    campaignId: row.id,
    campaignName: row.name,
    action,
    confidence,
    reasons,
    metrics: {
      spend: m.spend,
      revenue: m.revenue,
      roas: m.roas,
      cpa: m.cpa,
      cpl: m.cpl,
      ctr: m.ctr,
      frequency: m.frequency,
      lucro: m.lucro,
      leads: m.leads,
      vendas: m.vendas,
    },
  };
}

export function analyzeAllCampaigns(
  campaigns: CampaignDashboardRow[]
): CampaignRecommendation[] {
  return campaigns.map(analyzeCampaign);
}

function formatBRL(n: number) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    maximumFractionDigits: 0,
  }).format(n);
}
