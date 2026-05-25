import Image from "next/image";
import { Mail, Phone, Calendar } from "lucide-react";
import { LeadAttributionCell } from "@/components/leads/lead-attribution-cell";
import type { LeadAttributionInput } from "@/lib/lead-attribution";

type LeadRow = LeadAttributionInput & {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  source: string | null;
  createdAt: Date;
  creative?: { thumbnailUrl: string | null } | null;
};

export function LeadsTable({ leads }: { leads: LeadRow[] }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-arco/20 bg-arco-surface/50">
      <div className="border-b border-arco/15 bg-[#14082a]/40 px-5 py-3">
        <p className="text-sm text-violet-200/70">
          Cada linha é uma pessoa. A coluna do meio explica{" "}
          <strong className="font-medium text-violet-100">
            de qual campanha e anúncio
          </strong>{" "}
          ela veio.
        </p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead>
            <tr className="border-b border-arco/15 bg-arco-surface/80 text-[11px] font-semibold uppercase tracking-wide text-violet-300/55">
              <th className="px-5 py-3.5 w-[28%]">Quem é o lead</th>
              <th className="px-5 py-3.5 min-w-[300px]">De onde veio</th>
              <th className="px-5 py-3.5 w-20 text-center">Criativo</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-arco/10">
            {leads.map((lead) => (
              <tr
                key={lead.id}
                className="align-top transition-colors hover:bg-arco/5"
              >
                <td className="px-5 py-4">
                  <p className="text-base font-semibold leading-snug text-white">
                    {lead.name}
                  </p>
                  <ul className="mt-2 space-y-1 text-xs text-violet-200/65">
                    {lead.email && (
                      <li className="flex items-center gap-1.5">
                        <Mail className="h-3.5 w-3.5 shrink-0 text-violet-400/60" />
                        {lead.email}
                      </li>
                    )}
                    {lead.phone && (
                      <li className="flex items-center gap-1.5">
                        <Phone className="h-3.5 w-3.5 shrink-0 text-violet-400/60" />
                        {lead.phone}
                      </li>
                    )}
                    {!lead.email &&
                      !lead.phone &&
                      lead.source === "meta_insights" && (
                        <li className="italic text-violet-300/45">
                          Sem e-mail/telefone — só rastreio pelo anúncio
                        </li>
                      )}
                    <li className="flex items-center gap-1.5 text-violet-300/50">
                      <Calendar className="h-3.5 w-3.5 shrink-0" />
                      {new Date(lead.createdAt).toLocaleString("pt-BR", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </li>
                  </ul>
                </td>
                <td className="px-5 py-4">
                  <LeadAttributionCell lead={lead} />
                </td>
                <td className="px-5 py-4 text-center">
                  {lead.creative?.thumbnailUrl ? (
                    <Image
                      src={lead.creative.thumbnailUrl}
                      alt=""
                      width={56}
                      height={56}
                      className="mx-auto h-14 w-14 rounded-lg object-cover ring-1 ring-arco/25"
                      unoptimized
                    />
                  ) : (
                    <span className="text-xs text-violet-400/35">—</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
