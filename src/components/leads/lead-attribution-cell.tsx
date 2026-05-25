import Link from "next/link";
import { Megaphone, Layers, ImageIcon, AlertCircle } from "lucide-react";
import { getLeadAttribution, type LeadAttributionInput } from "@/lib/lead-attribution";

export function LeadAttributionCell({ lead }: { lead: LeadAttributionInput }) {
  const attr = getLeadAttribution(lead);

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="rounded-md border border-arco/30 bg-arco/10 px-2 py-0.5 text-[11px] font-medium text-arco-light">
          {attr.sourceLabel}
        </span>
        {attr.platformLabel && (
          <span className="text-[11px] text-violet-300/60">{attr.platformLabel}</span>
        )}
      </div>

      <div className="space-y-1.5 text-sm">
        <div className="flex items-start gap-2">
          <Megaphone className="mt-0.5 h-3.5 w-3.5 shrink-0 text-violet-400" />
          <div className="min-w-0">
            <p className="text-[10px] uppercase tracking-wide text-violet-300/50">
              Campanha
            </p>
            {attr.campaignId ? (
              <Link
                href={`/campanhas/${attr.campaignId}`}
                className="font-medium text-white hover:text-arco-light hover:underline"
              >
                {attr.campaignName}
              </Link>
            ) : (
              <p className="font-medium text-violet-200/75">{attr.campaignName}</p>
            )}
          </div>
        </div>

        {attr.adSetName && (
          <div className="flex items-start gap-2 pl-1">
            <Layers className="mt-0.5 h-3.5 w-3.5 shrink-0 text-violet-400/70" />
            <div className="min-w-0">
              <p className="text-[10px] uppercase tracking-wide text-violet-300/50">
                Conjunto de anúncios
              </p>
              <p className="text-violet-100/90">{attr.adSetName}</p>
            </div>
          </div>
        )}

        <div className="flex items-start gap-2">
          <ImageIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-violet-400" />
          <div className="min-w-0">
            <p className="text-[10px] uppercase tracking-wide text-violet-300/50">
              Anúncio / criativo
            </p>
            <p className="font-medium text-white">{attr.adName}</p>
            {lead.metaAdId && (
              <p className="font-mono text-[10px] text-violet-300/40">
                ID {lead.metaAdId}
              </p>
            )}
          </div>
        </div>
      </div>

      {attr.trackingNote && (
        <p className="flex items-start gap-1 text-[11px] text-amber-200/80">
          <AlertCircle className="mt-0.5 h-3 w-3 shrink-0" />
          {attr.trackingNote}
        </p>
      )}
    </div>
  );
}
