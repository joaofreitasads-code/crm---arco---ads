import { AgentChat } from "@/components/agent/agent-chat";
import { Bot } from "lucide-react";

export const dynamic = "force-dynamic";

export default function AgentePage() {
  return (
    <div className="min-h-full p-8">
      <header className="mb-6">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-arco/20">
            <Bot className="h-6 w-6 text-arco-light" />
          </div>
          <div>
            <h1 className="text-2xl font-semibold text-white">Agente de IA</h1>
            <p className="mt-1 text-[15px] text-violet-100/80">
              Analisa métricas e indica o que manter, pausar ou observar
            </p>
          </div>
        </div>
      </header>
      <AgentChat />
    </div>
  );
}
