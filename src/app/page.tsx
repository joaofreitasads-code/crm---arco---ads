import { getDashboardData } from "@/lib/dashboard-cache";
import { KpiLime } from "@/components/dashboard/kpi-lime";
import { CampaignDashboardCard } from "@/components/dashboard/campaign-card";
import { MetaSyncButton } from "@/components/meta-sync-button";
import { MetaPerformanceReportPanel } from "@/components/dashboard/meta-performance-report";
import { BrandLogo } from "@/components/brand-logo";
import { CreativeHighlightsPanel } from "@/components/dashboard/creative-highlights";
import { formatCurrency } from "@/lib/utils";
import Link from "next/link";

export default async function DashboardPage() {
  const data = await getDashboardData();

  return (
    <div className="min-h-full">
      <div className="border-b border-arco/25 bg-gradient-to-r from-[#2a1458] via-[#3b1a7a] to-[#2a1458] px-8 py-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <BrandLogo size={56} showText={false} />
            <div>
              <h1 className="text-2xl font-semibold text-white">Dashboard</h1>
              <p className="mt-1 text-[15px] text-violet-100/80">
                Campanhas ativas no momento
              </p>
              <p className="mt-0.5 text-sm text-violet-200/60">{data.dataNote}</p>
              {data.syncedAt && (
                <p className="mt-1 text-sm text-violet-200/50">
                  Atualizado:{" "}
                  {data.syncedAt.toLocaleString("pt-BR", {
                    dateStyle: "short",
                    timeStyle: "short",
                  })}
                </p>
              )}
            </div>
          </div>
          <div className="flex flex-col items-end gap-3">
            <MetaSyncButton />
            <MetaPerformanceReportPanel />
          </div>
        </div>
      </div>

      <div className="space-y-8 p-8">
        <section>
          <h2 className="mb-4 text-base font-semibold text-white">
            Métricas gerais
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5">
            {data.kpis.map((kpi) => (
              <KpiLime
                key={kpi.key}
                label={kpi.label}
                value={
                  kpi.key === "pixel"
                    ? data.pixelHealthLabel
                    : String(kpi.value)
                }
                status={kpi.status}
                statusLabel={kpi.statusLabel}
                trend={kpi.trend}
                hint={kpi.hint}
                highlight={kpi.key === "roas"}
              />
            ))}
          </div>
        </section>

        <CreativeHighlightsPanel highlights={data.creativeHighlights} />

        <section className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-xl border border-arco/20 bg-arco-surface p-5">
            <h2 className="mb-3 text-base font-semibold text-white">
              Conexão Meta
            </h2>
            <div className="space-y-4">
              <div>
                <p className="text-sm text-violet-200/70">Pixel</p>
                <p
                  className={`text-lg font-semibold ${
                    data.pixelHealth === "ok" ? "text-arco-light" : "text-red-300"
                  }`}
                >
                  {data.pixelHealthLabel}
                </p>
              </div>
              <div>
                <p className="text-sm text-violet-200/70">Sincronização</p>
                <p
                  className={`font-semibold ${
                    data.apiStatus === "ok" ? "text-arco-light" : "text-red-300"
                  }`}
                >
                  {data.apiStatus === "ok" ? "Conectada" : "Erro na última sync"}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-arco/20 bg-arco-surface p-5">
            <h2 className="mb-3 text-base font-semibold text-white">
              Retorno por campanha
            </h2>
            <ul className="max-h-40 space-y-2 overflow-y-auto">
              {data.campaignReturns.map((c) => (
                <li
                  key={c.id}
                  className="flex items-center justify-between rounded-lg bg-arco-surface-2/80 px-3 py-2 text-sm"
                >
                  <span className="truncate pr-2 text-violet-100">{c.name}</span>
                  <span className="shrink-0 font-medium text-arco-light">
                    {c.roas.toFixed(2)}x · {formatCurrency(c.revenue)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-white">
              Campanhas — detalhamento
            </h2>
            <Link
              href="/campanhas"
              className="text-sm font-medium text-arco-light hover:text-white"
            >
              Ver todas →
            </Link>
          </div>
          <div className="space-y-4">
            {data.campaigns.length === 0 ? (
              <p className="text-violet-200/60">
                Sincronize o Meta Ads para carregar campanhas.
              </p>
            ) : (
              data.campaigns.map((row) => (
                <CampaignDashboardCard key={row.id} row={row} />
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

