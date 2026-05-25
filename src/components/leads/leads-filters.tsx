"use client";

import { useRouter, useSearchParams } from "next/navigation";

type CampaignOption = { id: string; name: string };

const SOURCES = [
  { value: "", label: "Todas as origens" },
  { value: "meta_lead_form", label: "Formulário Lead Ads (Meta)" },
  { value: "meta_web", label: "Site / pixel Meta" },
  { value: "meta_insights", label: "Importado das métricas" },
  { value: "manual", label: "Cadastro manual" },
  { value: "api", label: "API / Webhook" },
  { value: "organic", label: "Orgânico" },
];

export function LeadsFilters({ campaigns }: { campaigns: CampaignOption[] }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const campanha = searchParams.get("campanha") ?? "";
  const origem = searchParams.get("origem") ?? "";

  function update(key: string, value: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (value) params.set(key, value);
    else params.delete(key);
    const q = params.toString();
    router.push(q ? `/leads?${q}` : "/leads");
  }

  const selectClass =
    "mt-1.5 w-full rounded-lg border border-arco/25 bg-[#14082a] px-3 py-2.5 text-sm text-white focus:border-arco/45 focus:outline-none";

  return (
    <div className="space-y-4">
      <label className="block">
        <span className="text-xs font-medium text-violet-200/70">
          Campanha
        </span>
        <p className="text-[10px] text-violet-400/45">
          Mostrar só leads desta campanha
        </p>
        <select
          value={campanha}
          onChange={(e) => update("campanha", e.target.value)}
          className={selectClass}
        >
          <option value="">Todas as campanhas</option>
          {campaigns.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </label>
      <label className="block">
        <span className="text-xs font-medium text-violet-200/70">
          Tipo de origem
        </span>
        <p className="text-[10px] text-violet-400/45">
          Como o lead chegou ao CRM
        </p>
        <select
          value={origem}
          onChange={(e) => update("origem", e.target.value)}
          className={selectClass}
        >
          {SOURCES.map((s) => (
            <option key={s.value || "all"} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
      </label>
      {(campanha || origem) && (
        <button
          type="button"
          onClick={() => router.push("/leads")}
          className="w-full rounded-lg border border-arco/20 py-2 text-xs font-medium text-violet-200/70 hover:bg-arco/10"
        >
          Limpar filtros
        </button>
      )}
    </div>
  );
}
