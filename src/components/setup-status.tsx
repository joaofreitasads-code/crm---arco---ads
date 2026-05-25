"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, XCircle, Loader2 } from "lucide-react";

type Status = {
  database: boolean;
  meta: boolean;
  openai: boolean;
  auth: boolean;
  model: string;
};

function Row({ ok, label }: { ok: boolean; label: string }) {
  return (
    <li className="flex items-center gap-2 text-sm">
      {ok ? (
        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
      ) : (
        <XCircle className="h-4 w-4 shrink-0 text-red-400" />
      )}
      <span className={ok ? "text-violet-100" : "text-red-200/90"}>{label}</span>
    </li>
  );
}

export function SetupStatus() {
  const [status, setStatus] = useState<Status | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    fetch("/api/setup/status")
      .then((r) => r.json())
      .then((d) => setStatus(d))
      .catch(() => setError(true));
  }, []);

  return (
    <section className="rounded-xl border border-arco/20 bg-arco-surface p-5">
      <h2 className="mb-3 text-sm font-medium text-violet-200/80">Status do sistema</h2>
      {!status && !error && (
        <div className="flex items-center gap-2 text-sm text-violet-300/60">
          <Loader2 className="h-4 w-4 animate-spin" />
          Verificando…
        </div>
      )}
      {error && (
        <p className="text-sm text-red-300">Não foi possível carregar o status.</p>
      )}
      {status && (
        <ul className="space-y-2">
          <Row ok={status.database} label="Banco de dados" />
          <Row ok={status.meta} label="Meta Ads (token + conta)" />
          <Row
            ok={status.openai}
            label={`OpenAI — Agente Performance (${status.model})`}
          />
          <Row
            ok={status.auth}
            label={
              status.auth
                ? "Login do CRM ativo"
                : "Login do CRM desativado (falta AUTH_SECRET ou senha)"
            }
          />
        </ul>
      )}
    </section>
  );
}
