"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Filter, X } from "lucide-react";

type CampaignOption = { id: string; name: string };

const SOURCES = [
  { value: "", label: "Todas as origens" },
  { value: "respondi", label: "Respondi (formulário)" },
  { value: "meta_lead_form", label: "Formulário Lead Ads" },
  { value: "meta_web", label: "Site / pixel" },
  { value: "meta_insights", label: "Métricas do anúncio" },
  { value: "manual", label: "Manual" },
  { value: "api", label: "API / Webhook" },
  { value: "organic", label: "Orgânico" },
];

export function LeadsFiltersBar({ campaigns }: { campaigns: CampaignOption[] }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const campanha = searchParams.get("campanha") ?? "";
  const origem = searchParams.get("origem") ?? "";
  const hasFilter = !!(campanha || origem);

  function update(key: string, value: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (value) params.set(key, value);
    else params.delete(key);
    const q = params.toString();
    router.push(q ? `/leads?${q}` : "/leads");
  }

  const selectClass =
    "rounded-lg border border-arco/25 bg-[#14082a] px-3 py-2 text-sm text-white focus:border-arco/45 focus:outline-none";

  return (
    <div className="flex flex-wrap items-end gap-4 rounded-2xl border border-arco/20 bg-arco-surface/50 px-5 py-4">
      <div className="flex items-center gap-2 text-violet-200/70">
        <Filter className="h-4 w-4 text-arco-light" />
        <span className="text-sm font-semibold text-white">Filtros</span>
      </div>
      <label className="flex min-w-[220px] flex-1 flex-col gap-1 sm:max-w-xs">
        <span className="text-[11px] font-medium text-violet-300/55">Campanha</span>
        <select
          value={campanha}
          onChange={(e) => update("campanha", e.target.value)}
          className={selectClass}
        >
          <option value="">Todas</option>
          {campaigns.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </label>
      <label className="flex min-w-[200px] flex-1 flex-col gap-1 sm:max-w-xs">
        <span className="text-[11px] font-medium text-violet-300/55">Origem do lead</span>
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
      {hasFilter && (
        <button
          type="button"
          onClick={() => router.push("/leads")}
          className="inline-flex items-center gap-1.5 rounded-lg border border-arco/25 px-3 py-2 text-sm text-violet-200/80 hover:bg-arco/10"
        >
          <X className="h-4 w-4" />
          Limpar
        </button>
      )}
    </div>
  );
}
