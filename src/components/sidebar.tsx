"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  Megaphone,
  Sparkles,
  TrendingUp,
  Settings,
  LayoutList,
  Bot,
  LogOut,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { BrandLogo } from "@/components/brand-logo";
const links = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/leads", label: "Leads", icon: Users },
  { href: "/campanhas", label: "Campanhas", icon: Megaphone },
  { href: "/criativos", label: "Criativos", icon: Sparkles },
  { href: "/insights", label: "Cliques & conversão", icon: TrendingUp },
  { href: "/agente", label: "Performance IA", icon: Bot },
  { href: "/configuracoes", label: "Meta Ads", icon: Settings },
  { href: "/metricas-campanhas", label: "Métricas por campanha", icon: LayoutList },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="flex w-64 shrink-0 flex-col border-r border-arco/20 bg-arco-surface">
      <div className="border-b border-arco/20 px-5 py-5">
        <BrandLogo size={48} />
      </div>
      <nav className="flex-1 space-y-1 p-3">
        {links.map(({ href, label, icon: Icon }) => {
          const active =
            pathname === href || (href !== "/" && pathname.startsWith(href));
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-[15px] font-medium transition-colors",
                active
                  ? "bg-arco/20 text-theme-heading"
                  : "text-theme-muted hover:bg-arco-surface-2 hover:text-theme-heading"
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {label}
            </Link>
          );
        })}
      </nav>
      <div className="border-t border-arco/20 p-3">
        <button
          type="button"
          onClick={async () => {
            await fetch("/api/auth/logout", { method: "POST" });
            window.location.href = "/login";
          }}
          className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-theme-muted hover:bg-arco-surface-2 hover:text-theme-heading"
        >
          <LogOut className="h-4 w-4" />
          Sair
        </button>
        <p className="mt-2 px-3 text-xs text-theme-subtle">CRM ARCO ADS</p>
      </div>
    </aside>
  );
}
