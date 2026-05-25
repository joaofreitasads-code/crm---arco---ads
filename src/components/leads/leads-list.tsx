import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Phone,
  Mail,
  Megaphone,
  ImageIcon,
  MapPin,
  MessageCircle,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";
import { getLeadAttribution, type LeadAttributionInput } from "@/lib/lead-attribution";
import { formatPhoneDisplay, whatsAppUrl } from "@/lib/phone-utils";
import { parseFormAnswersJson } from "@/lib/respondi";

export type LeadListRow = LeadAttributionInput & {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  source: string | null;
  status: string;
  createdAt: Date;
  respondiStatus?: string | null;
  respondiScore?: number | null;
  respondiFormName?: string | null;
  formAnswersJson?: string | null;
  creative?: {
    id: string;
    name: string;
    metaAdId: string;
    thumbnailUrl: string | null;
    adSet?: { name: string } | null;
  } | null;
};

function Th({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <th
      className={`px-4 py-3.5 text-left text-[11px] font-bold uppercase tracking-wider text-violet-300/60 ${className}`}
    >
      {children}
    </th>
  );
}

function Td({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <td className={`px-4 py-4 align-top ${className}`}>{children}</td>;
}

function FieldLabel({ children }: { children: ReactNode }) {
  return (
    <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-violet-400/55">
      {children}
    </p>
  );
}

export function LeadsList({
  leads,
  showFormAnswers = false,
}: {
  leads: LeadListRow[];
  showFormAnswers?: boolean;
}) {
  return (
    <div className="overflow-hidden rounded-2xl border border-arco/20 bg-arco-surface/40 shadow-lg shadow-black/10">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[1100px] border-collapse text-sm">
          <thead>
            <tr className="border-b border-arco/20 bg-[#14082a]/80">
              <Th className="w-[14%]">Lead</Th>
              <Th className="w-[14%]">Telefone</Th>
              <Th className="w-[12%]">E-mail</Th>
              <Th className="w-[14%]">Origem</Th>
              <Th className="w-[18%]">Campanha</Th>
              <Th className="w-[22%]">Anúncio</Th>
              <Th className="w-[6%] text-center">Status</Th>
            </tr>
          </thead>
          <tbody>
            {leads.map((lead, i) => (
              <LeadRow
                key={lead.id}
                lead={lead}
                zebra={i % 2 === 1}
                showFormAnswers={showFormAnswers}
              />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function LeadRow({
  lead,
  zebra,
  showFormAnswers,
}: {
  lead: LeadListRow;
  zebra: boolean;
  showFormAnswers: boolean;
}) {
  const attr = getLeadAttribution(lead);
  const wa = lead.phone ? whatsAppUrl(lead.phone) : null;
  const form = parseFormAnswersJson(lead.formAnswersJson);
  const hasFormBlock =
    showFormAnswers && (form.answers.length > 0 || Object.keys(form.utms).length > 0);

  return (
    <>
    <tr
      className={`border-b border-arco/10 transition-colors hover:bg-arco/8 ${
        zebra ? "bg-[#14082a]/25" : "bg-transparent"
      }`}
    >
      <Td>
        <FieldLabel>Nome</FieldLabel>
        <p className="text-base font-semibold leading-tight text-white">{lead.name}</p>
        {lead.source === "respondi" && lead.respondiFormName && (
          <p className="mt-1 text-[11px] text-emerald-300/70">{lead.respondiFormName}</p>
        )}
        {lead.respondiStatus && (
          <p className="mt-1 text-[10px] uppercase tracking-wide text-violet-400/45">
            {lead.respondiStatus}
            {lead.respondiScore != null ? ` · score ${lead.respondiScore}` : ""}
          </p>
        )}
        <p className="mt-2 text-xs text-violet-300/50">
          {new Date(lead.createdAt).toLocaleString("pt-BR", {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
          })}
        </p>
      </Td>

      <Td>
        <FieldLabel>Telefone</FieldLabel>
        {lead.phone ? (
          <div className="space-y-2">
            <a
              href={wa ?? `tel:${lead.phone}`}
              target={wa ? "_blank" : undefined}
              rel={wa ? "noopener noreferrer" : undefined}
              className="inline-flex items-center gap-2 text-lg font-semibold tabular-nums tracking-tight text-white hover:text-arco-light"
            >
              <Phone className="h-4 w-4 shrink-0 text-emerald-400" />
              {formatPhoneDisplay(lead.phone)}
            </a>
            {wa && (
              <a
                href={wa}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-md bg-emerald-500/15 px-2 py-1 text-[11px] font-medium text-emerald-300 hover:bg-emerald-500/25"
              >
                <MessageCircle className="h-3 w-3" />
                Abrir WhatsApp
              </a>
            )}
          </div>
        ) : (
          <div className="rounded-lg border border-dashed border-violet-500/20 bg-violet-500/5 px-2 py-2">
            <p className="text-sm font-medium text-violet-300/45">Sem telefone</p>
            <p className="mt-0.5 text-[10px] leading-snug text-violet-400/40">
              {lead.source === "meta_insights"
                ? "Lead só por métrica do anúncio"
                : "Cadastre ou use formulário Meta"}
            </p>
          </div>
        )}
      </Td>

      <Td>
        <FieldLabel>E-mail</FieldLabel>
        {lead.email ? (
          <a
            href={`mailto:${lead.email}`}
            className="inline-flex items-start gap-1.5 break-all text-sm text-violet-100 hover:text-arco-light"
          >
            <Mail className="mt-0.5 h-3.5 w-3.5 shrink-0 text-violet-400/60" />
            {lead.email}
          </a>
        ) : (
          <p className="text-sm text-violet-400/40">—</p>
        )}
      </Td>

      <Td>
        <FieldLabel>De onde veio</FieldLabel>
        <div className="space-y-1.5">
          <span className="inline-flex items-center gap-1 rounded-lg border border-arco/30 bg-arco/15 px-2.5 py-1 text-xs font-semibold text-arco-light">
            <MapPin className="h-3 w-3 shrink-0" />
            {attr.sourceLabel}
          </span>
          {attr.platformLabel && (
            <p className="text-xs text-violet-200/60">{attr.platformLabel}</p>
          )}
        </div>
      </Td>

      <Td>
        <FieldLabel>Campanha Meta</FieldLabel>
        <div className="flex items-start gap-2">
          <Megaphone className="mt-0.5 h-4 w-4 shrink-0 text-violet-400/70" />
          <div className="min-w-0">
            {attr.campaignId ? (
              <Link
                href={`/campanhas/${attr.campaignId}`}
                className="block font-medium leading-snug text-white hover:text-arco-light hover:underline"
              >
                {attr.campaignName}
              </Link>
            ) : (
              <p className="font-medium leading-snug text-amber-200/90">
                {attr.campaignName}
              </p>
            )}
            {lead.metaCampaignId && (
              <p className="mt-1 font-mono text-[10px] text-violet-400/45">
                ID {lead.metaCampaignId}
              </p>
            )}
          </div>
        </div>
      </Td>

      <Td>
        <FieldLabel>Anúncio / criativo</FieldLabel>
        <div className="flex gap-3">
          {lead.creative?.thumbnailUrl ? (
            <Image
              src={lead.creative.thumbnailUrl}
              alt=""
              width={64}
              height={64}
              className="h-16 w-16 shrink-0 rounded-lg object-cover ring-2 ring-arco/25"
              unoptimized
            />
          ) : (
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg bg-arco/10 ring-1 ring-arco/20">
              <ImageIcon className="h-6 w-6 text-violet-400/35" />
            </div>
          )}
          <div className="min-w-0 flex-1">
            <p className="font-semibold leading-snug text-white">{attr.adName}</p>
            {attr.adSetName && (
              <p className="mt-1 text-xs text-violet-200/55">
                Conjunto: {attr.adSetName}
              </p>
            )}
            {lead.metaAdId && (
              <p className="mt-1 font-mono text-[10px] text-violet-400/45">
                Anúncio ID {lead.metaAdId}
              </p>
            )}
          </div>
        </div>
        {attr.trackingNote && (
          <p className="mt-2 flex items-start gap-1 text-[11px] leading-snug text-amber-200/75">
            <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" />
            {attr.trackingNote}
          </p>
        )}
      </Td>

      <Td className="text-center">
        {attr.isFullyTracked ? (
          <span
            className="inline-flex flex-col items-center gap-0.5 text-emerald-400"
            title="Campanha e anúncio identificados"
          >
            <CheckCircle2 className="h-5 w-5" />
            <span className="text-[9px] font-semibold uppercase">OK</span>
          </span>
        ) : (
          <span
            className="inline-flex flex-col items-center gap-0.5 text-amber-400"
            title="Falta campanha ou anúncio"
          >
            <AlertTriangle className="h-5 w-5" />
            <span className="text-[9px] font-semibold uppercase">Parcial</span>
          </span>
        )}
      </Td>
    </tr>
    {hasFormBlock && (
      <tr className={zebra ? "bg-[#14082a]/25" : "bg-transparent"}>
        <td colSpan={7} className="px-4 pb-4 pt-0">
          <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 px-4 py-3">
            <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-emerald-300/80">
              Respostas do formulário
            </p>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {form.answers.map((a) => (
                <div
                  key={`${lead.id}-${a.question}`}
                  className="rounded-lg border border-arco/15 bg-[#14082a]/60 px-3 py-2"
                >
                  <p className="text-[10px] font-medium text-violet-300/55">{a.question}</p>
                  <p className="mt-0.5 text-sm text-white">{a.answer || "—"}</p>
                </div>
              ))}
            </div>
            {Object.keys(form.utms).length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {Object.entries(form.utms).map(([k, v]) =>
                  v ? (
                    <span
                      key={k}
                      className="rounded-md bg-arco/15 px-2 py-0.5 font-mono text-[10px] text-violet-200/70"
                    >
                      {k}={v}
                    </span>
                  ) : null
                )}
              </div>
            )}
          </div>
        </td>
      </tr>
    )}
    </>
  );
}
