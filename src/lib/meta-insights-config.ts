/** Período dos insights — deve coincidir com o filtro do Gerenciador de Anúncios. */
export const META_INSIGHTS_DATE_PRESETS = [
  "today",
  "yesterday",
  "last_7d",
  "last_14d",
  "last_28d",
  "last_30d",
  "last_90d",
  "this_month",
  "maximum",
] as const;

export type MetaInsightsDatePreset =
  (typeof META_INSIGHTS_DATE_PRESETS)[number];

const PRESET_LABELS: Record<MetaInsightsDatePreset, string> = {
  today: "Hoje",
  yesterday: "Ontem",
  last_7d: "Últimos 7 dias",
  last_14d: "Últimos 14 dias",
  last_28d: "Últimos 28 dias",
  last_30d: "Últimos 30 dias",
  last_90d: "Últimos 90 dias",
  this_month: "Este mês",
  maximum: "Máximo (vida da campanha)",
};

/** Padrão = maximum, igual ao total da campanha no Gerenciador (ex.: 20 compras no site). */
export function getMetaInsightsDatePreset(): MetaInsightsDatePreset {
  const raw = process.env.META_INSIGHTS_DATE_PRESET?.trim() as
    | MetaInsightsDatePreset
    | undefined;
  if (raw && META_INSIGHTS_DATE_PRESETS.includes(raw)) return raw;
  return "maximum";
}

export function getMetaInsightsPeriodLabel(): string {
  return PRESET_LABELS[getMetaInsightsDatePreset()];
}

export function getMetaInsightsPeriodShort(): string {
  const preset = getMetaInsightsDatePreset();
  if (preset === "maximum") return "máximo";
  if (preset === "this_month") return "este mês";
  return PRESET_LABELS[preset].toLowerCase();
}
