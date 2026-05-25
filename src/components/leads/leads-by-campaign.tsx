import { getLeadAttribution, type LeadAttributionInput } from "@/lib/lead-attribution";
import { PieChart } from "lucide-react";

type LeadRow = LeadAttributionInput & { id: string };

export function LeadsByCampaign({ leads }: { leads: LeadRow[] }) {
  const groups = new Map<
    string,
    { name: string; count: number; ads: Map<string, number> }
  >();

  for (const lead of leads) {
    const attr = getLeadAttribution(lead);
    const key = attr.campaignId ?? attr.campaignName;
    if (!groups.has(key)) {
      groups.set(key, { name: attr.campaignName, count: 0, ads: new Map() });
    }
    const g = groups.get(key)!;
    g.count++;
    const adKey = attr.adName;
    g.ads.set(adKey, (g.ads.get(adKey) ?? 0) + 1);
  }

  if (groups.size === 0) return null;

  const sorted = [...groups.values()].sort((a, b) => b.count - a.count);

  return (
    <div className="rounded-2xl border border-arco/20 bg-arco-surface/50 p-5">
      <div className="flex items-start gap-2">
        <PieChart className="mt-0.5 h-5 w-5 shrink-0 text-arco-light" />
        <div>
          <h2 className="text-sm font-semibold text-white">
            Resumo por campanha
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-violet-200/55">
            Quantos leads cada campanha e cada anúncio trouxe nesta lista.
          </p>
        </div>
      </div>
      <ul className="mt-5 space-y-3">
        {sorted.map((g) => (
          <li
            key={g.name}
            className="rounded-xl border border-arco/12 bg-[#14082a]/50 px-4 py-3"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-semibold leading-snug text-white">
                {g.name}
              </span>
              <span className="shrink-0 rounded-full bg-arco/25 px-2.5 py-0.5 text-xs font-bold tabular-nums text-arco-light">
                {g.count}
              </span>
            </div>
            <p className="mt-0.5 text-[10px] text-violet-400/45">
              {g.count === 1 ? "lead" : "leads"} nesta campanha
            </p>
            <ul className="mt-3 space-y-1.5 border-t border-arco/10 pt-3">
              {[...g.ads.entries()]
                .sort((a, b) => b[1] - a[1])
                .map(([ad, n]) => (
                  <li
                    key={ad}
                    className="flex items-center justify-between gap-2 text-xs"
                  >
                    <span className="truncate text-violet-100/85">
                      <span className="text-violet-500/60">Anúncio · </span>
                      {ad}
                    </span>
                    <span className="shrink-0 font-semibold tabular-nums text-violet-300/70">
                      {n}
                    </span>
                  </li>
                ))}
            </ul>
          </li>
        ))}
      </ul>
    </div>
  );
}
