import { MetaSyncButton } from "@/components/meta-sync-button";
import { SetupStatus } from "@/components/setup-status";

export const dynamic = "force-dynamic";

export default function ConfiguracoesPage() {
  return (
    <div className="flex min-h-full flex-col gap-8 p-8">
      <header>
        <h1 className="text-2xl font-semibold text-white">Configurações</h1>
        <p className="mt-1 text-sm text-violet-200/60">
          Status das integrações e sincronização Meta Ads
        </p>
      </header>
      <SetupStatus />
      <section>
        <h2 className="mb-3 text-sm font-medium text-violet-200/80">Meta Ads</h2>
        <MetaSyncButton minimal />
      </section>
    </div>
  );
}
