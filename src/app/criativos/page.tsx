import { classifyCreatives } from "@/lib/metrics";
import { buildCreativeHighlights } from "@/lib/creative-highlights";
import { formatCurrency, formatPercent, formatNumber } from "@/lib/utils";
import { MetaSyncButton } from "@/components/meta-sync-button";
import { CreativeHighlightsPanel } from "@/components/dashboard/creative-highlights";
import Image from "next/image";
import { Trophy, TrendingDown } from "lucide-react";
import type { Creative } from "@/generated/prisma/client";

export const dynamic = "force-dynamic";

export default async function CriativosPage() {
  const [{ winners, losers, advanced }, highlights] = await Promise.all([
    classifyCreatives(),
    buildCreativeHighlights(),
  ]);

  const champions = advanced
    ? [
        { title: "Maior CTR", icon: "🎯", creative: advanced.maiorCtr, pick: (c: Creative) => formatPercent(c.ctr) },
        { title: "Menor CPL", icon: "💰", creative: advanced.menorCpl, pick: (c: Creative) => formatCurrency(c.cpl) },
        { title: "Melhor retenção", icon: "⏱", creative: advanced.melhorRetencao, pick: (c: Creative) => formatPercent(c.retention3s) },
        { title: "Maior ROAS", icon: "🚀", creative: advanced.maiorRoas, pick: (c: Creative) => `${c.roas.toFixed(2)}x` },
        { title: "Menor CPC", icon: "📉", creative: advanced.menorCpc, pick: (c: Creative) => formatCurrency(c.cpc) },
        { title: "Melhor hook", icon: "🪝", creative: advanced.maiorCtr, pick: (c: Creative) => c.hookText?.slice(0, 40) ?? "—" },
      ].filter((x) => x.creative)
    : [];

  return (
    <div className="p-8">
      <header className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Criativos campeões</h1>
          <p className="mt-1 text-slate-400">
            Ranking por CTR, CPL, CPC, ROAS e retenção
          </p>
        </div>
        <MetaSyncButton />
      </header>

      <div className="mb-10">
        <CreativeHighlightsPanel highlights={highlights} />
      </div>

      {champions.length > 0 && (
        <section className="mb-10">
          <h2 className="mb-4 flex items-center gap-2 text-lg font-bold text-amber-400">
            <Trophy className="h-5 w-5" />
            Pódio — campeões por métrica
          </h2>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {champions.map(({ title, icon, creative, pick }) =>
              creative ? (
                <ChampionPodiumCard
                  key={title}
                  title={title}
                  icon={icon}
                  creative={creative}
                  highlight={pick(creative)}
                />
              ) : null
            )}
          </div>
        </section>
      )}

      {advanced && (
        <section className="mb-10 rounded-xl border border-amber-500/40 bg-gradient-to-br from-amber-500/10 to-yellow-600/5 p-6">
          <h2 className="mb-4 text-lg font-semibold text-amber-200">
            Padrões dos vencedores
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Insight
              label="Melhor vídeo"
              value={
                advanced.melhorVideo
                  ? `${advanced.melhorVideo.name} · ${formatPercent(advanced.melhorVideo.retention3s)}`
                  : "—"
              }
            />
            <Insight
              label="Melhor copy"
              value={advanced.melhorCopy?.copyText?.slice(0, 60) ?? advanced.melhorHook ?? "—"}
            />
            <Insight label="Melhor CTA" value={advanced.ctaVencedor ?? "—"} />
            <Insight
              label="Mais lucrativo"
              value={
                advanced.maisLucrativo
                  ? `${advanced.maisLucrativo.name} · ${formatCurrency(advanced.maisLucrativo.revenue - advanced.maisLucrativo.spend)}`
                  : "—"
              }
            />
          </div>
        </section>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <CreativeList
          title="Criativos vencedores"
          subtitle="Alto CTR · CPL baixo · ROAS forte"
          items={winners}
          variant="winner"
        />
        <CreativeList
          title="Criativos fracos"
          subtitle="CTR baixo · CPC alto · ROAS fraco"
          items={losers}
          variant="loser"
        />
      </div>
    </div>
  );
}

function Insight({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-slate-950/60 px-3 py-2">
      <p className="text-[10px] uppercase text-slate-500">{label}</p>
      <p className="mt-0.5 text-sm font-medium text-white">{value}</p>
    </div>
  );
}

function ChampionPodiumCard({
  title,
  icon,
  creative,
  highlight,
}: {
  title: string;
  icon: string;
  creative: Creative;
  highlight: string;
}) {
  return (
    <article className="relative overflow-hidden rounded-xl border-2 border-amber-500/50 bg-gradient-to-b from-amber-950/80 to-slate-950 p-4 shadow-lg shadow-amber-900/20">
      <div className="absolute right-2 top-2 text-2xl opacity-30">{icon}</div>
      <p className="text-xs font-bold uppercase tracking-wide text-amber-400">
        {title}
      </p>
      <p className="mt-1 text-2xl font-bold text-amber-300">{highlight}</p>
      <div className="mt-3 flex gap-3">
        {creative.thumbnailUrl && (
          <Image
            src={creative.thumbnailUrl}
            alt=""
            width={72}
            height={40}
            className="rounded border border-amber-500/30 object-cover"
            unoptimized
          />
        )}
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-white">
            {creative.name}
          </p>
          <p className="line-clamp-2 text-xs text-slate-400">
            {creative.hookText}
          </p>
        </div>
      </div>
      <div className="mt-3 grid grid-cols-4 gap-1 border-t border-amber-500/20 pt-3 text-center text-[10px]">
        <div>
          <p className="text-slate-500">Gasto</p>
          <p className="font-mono text-white">{formatCurrency(creative.spend)}</p>
        </div>
        <div>
          <p className="text-slate-500">CTR</p>
          <p className="font-mono text-cyan-400">{formatPercent(creative.ctr)}</p>
        </div>
        <div>
          <p className="text-slate-500">CPC</p>
          <p className="font-mono text-white">{formatCurrency(creative.cpc)}</p>
        </div>
        <div>
          <p className="text-slate-500">ROAS</p>
          <p className="font-mono text-emerald-400">{creative.roas.toFixed(1)}x</p>
        </div>
      </div>
    </article>
  );
}

function CreativeList({
  title,
  subtitle,
  items,
  variant,
}: {
  title: string;
  subtitle: string;
  items: Creative[];
  variant: "winner" | "loser";
}) {
  const isWinner = variant === "winner";

  return (
    <section
      className={`rounded-xl border p-6 ${
        isWinner
          ? "border-emerald-500/30 bg-emerald-500/5"
          : "border-red-500/30 bg-red-500/5"
      }`}
    >
      <h2
        className={`flex items-center gap-2 font-semibold ${
          isWinner ? "text-emerald-300" : "text-red-300"
        }`}
      >
        {isWinner ? <Trophy className="h-4 w-4" /> : <TrendingDown className="h-4 w-4" />}
        {title}
      </h2>
      <p className="mb-4 text-xs text-slate-500">{subtitle}</p>
      {items.length === 0 ? (
        <p className="text-sm text-slate-500">Nenhum criativo nesta lista.</p>
      ) : (
        <ul className="space-y-3">
          {items.map((c, i) => (
            <li
              key={c.id}
              className="rounded-lg border border-slate-800 bg-slate-950 p-3"
            >
              <div className="flex gap-3">
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                    isWinner
                      ? "bg-amber-500/20 text-amber-400"
                      : "bg-red-500/20 text-red-400"
                  }`}
                >
                  {i + 1}
                </span>
                {c.thumbnailUrl && (
                  <Image
                    src={c.thumbnailUrl}
                    alt=""
                    width={64}
                    height={36}
                    className="rounded object-cover"
                    unoptimized
                  />
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-white">
                    {c.name}
                  </p>
                  <p className="text-xs text-slate-500">{c.hookText}</p>
                  <div className="mt-2 grid grid-cols-3 gap-x-2 gap-y-1 text-[11px] sm:grid-cols-6">
                    <Metric label="CTR" value={formatPercent(c.ctr)} />
                    <Metric label="CPC" value={formatCurrency(c.cpc)} />
                    <Metric label="CPL" value={formatCurrency(c.cpl)} />
                    <Metric label="ROAS" value={`${c.roas.toFixed(1)}x`} />
                    <Metric
                      label="Gasto"
                      value={formatCurrency(c.spend)}
                    />
                    <Metric
                      label="Impr."
                      value={formatNumber(c.impressions)}
                    />
                    <Metric
                      label="Cliques"
                      value={formatNumber(c.clicks)}
                    />
                    <Metric
                      label="Ret. 3s"
                      value={formatPercent(c.retention3s)}
                    />
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <span className="text-slate-600">{label} </span>
      <span className="font-mono text-slate-300">{value}</span>
    </div>
  );
}
