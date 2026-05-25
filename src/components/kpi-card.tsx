import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";

type KpiCardProps = {
  label: string;
  value: string;
  sub?: string;
  trend?: "up" | "down" | "neutral";
  icon?: LucideIcon;
  highlight?: boolean;
  variant?: "dark" | "yellow";
};

export function KpiCard({
  label,
  value,
  sub,
  trend = "neutral",
  icon: Icon,
  highlight,
  variant = "dark",
}: KpiCardProps) {
  const isYellow = variant === "yellow";

  return (
    <div
      className={cn(
        "rounded-xl border p-4 transition-colors",
        isYellow &&
          (highlight
            ? "border-amber-500 bg-amber-100 shadow-md shadow-amber-200/50"
            : "border-amber-300/80 bg-amber-50/90"),
        !isYellow &&
          (highlight
            ? "border-cyan-500/40 bg-cyan-500/5"
            : "border-slate-800 bg-slate-900/50")
      )}
    >
      <div className="mb-2 flex items-center justify-between">
        <span
          className={cn(
            "text-xs font-medium uppercase tracking-wide",
            isYellow ? "text-amber-800/70" : "text-slate-400"
          )}
        >
          {label}
        </span>
        {Icon && (
          <Icon
            className={cn(
              "h-4 w-4",
              isYellow ? "text-amber-600" : "text-slate-500"
            )}
          />
        )}
      </div>
      <p
        className={cn(
          "text-2xl font-bold",
          isYellow ? "text-amber-950" : "text-white"
        )}
      >
        {value}
      </p>
      {sub && (
        <p
          className={cn(
            "mt-1 text-xs",
            trend === "up" && (isYellow ? "text-emerald-700" : "text-emerald-400"),
            trend === "down" && (isYellow ? "text-red-700" : "text-red-400"),
            trend === "neutral" &&
              (isYellow ? "text-amber-700/80" : "text-slate-500")
          )}
        >
          {sub}
        </p>
      )}
    </div>
  );
}
