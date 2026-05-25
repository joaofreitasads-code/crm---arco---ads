import { cn } from "@/lib/utils";
import type { MetricStatus } from "@/lib/dashboard-data";

const statusStyles: Record<MetricStatus, string> = {
  good: "border-arco/60 bg-arco/10 text-arco-light",
  bad: "border-red-400/50 bg-red-500/10 text-red-300",
  warning: "border-amber-400/50 bg-amber-500/10 text-amber-200",
  neutral: "border-violet-400/20 bg-arco-surface-2/80 text-violet-200",
};

const badgeStyles: Record<MetricStatus, string> = {
  good: "bg-arco text-white",
  bad: "bg-red-500 text-white",
  warning: "bg-amber-400 text-violet-950",
  neutral: "bg-violet-700/80 text-violet-100",
};

export function KpiLime({
  label,
  value,
  status,
  statusLabel,
  trend,
  highlight,
  hint,
}: {
  label: string;
  value: string;
  status: MetricStatus;
  statusLabel: string;
  trend?: "up" | "down" | "neutral";
  highlight?: boolean;
  hint?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-xl border-l-4 p-4 transition-all",
        statusStyles[status],
        highlight && "ring-1 ring-arco/40"
      )}
    >
      <div className="mb-2 flex items-start justify-between gap-2">
        <span className="text-sm font-medium leading-snug text-violet-100/90">
          {label}
        </span>
        <span
          className={cn(
            "shrink-0 rounded-md px-2 py-0.5 text-xs font-semibold",
            badgeStyles[status]
          )}
        >
          {statusLabel}
        </span>
      </div>
      <p className="text-2xl font-semibold tracking-tight text-white">{value}</p>
      {hint && (
        <p className="mt-1 text-[11px] leading-snug text-violet-300/55">{hint}</p>
      )}
      {trend && trend !== "neutral" && (
        <p
          className={cn(
            "mt-1 text-xs font-medium",
            trend === "up" ? "text-arco-light" : "text-red-300"
          )}
        >
          {trend === "up" ? "Subindo" : "Caindo"}
        </p>
      )}
      {status === "bad" && (
        <p className="mt-2 text-xs text-red-300/90">· ai é loucura</p>
      )}
    </div>
  );
}
