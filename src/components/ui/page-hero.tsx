import type { ReactNode } from "react";

export function PageHero({
  eyebrow,
  title,
  description,
  children,
  aside,
}: {
  eyebrow?: string;
  title: string;
  description: string;
  children?: ReactNode;
  aside?: ReactNode;
}) {
  return (
    <div className="border-b border-arco/25 bg-hero-gradient px-8 py-7">
      <div className="flex flex-wrap items-start justify-between gap-6">
        <div className="max-w-2xl">
          {eyebrow && (
            <p className="text-xs font-semibold uppercase tracking-widest text-arco-light/90">
              {eyebrow}
            </p>
          )}
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-theme-heading">
            {title}
          </h1>
          <p className="mt-2 text-[15px] leading-relaxed text-theme-muted">
            {description}
          </p>
          {children && <div className="mt-4">{children}</div>}
        </div>
        {aside && <div className="shrink-0">{aside}</div>}
      </div>
    </div>
  );
}

export function StatPill({
  label,
  value,
  hint,
}: {
  label: string;
  value: string | number;
  hint?: string;
}) {
  return (
    <div className="rounded-xl border border-arco/25 bg-theme-card px-4 py-3">
      <p className="text-[11px] font-medium uppercase tracking-wide text-theme-subtle">
        {label}
      </p>
      <p className="mt-0.5 text-xl font-semibold tabular-nums text-theme-heading">
        {value}
      </p>
      {hint && (
        <p className="mt-1 text-xs leading-snug text-theme-subtle">{hint}</p>
      )}
    </div>
  );
}

export function SectionBlock({
  title,
  description,
  children,
  className = "",
}: {
  title: string;
  description?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={className}>
      <div className="mb-4">
        <h2 className="text-base font-semibold text-theme-heading">{title}</h2>
        {description && (
          <p className="mt-1 max-w-3xl text-sm leading-relaxed text-theme-muted">
            {description}
          </p>
        )}
      </div>
      {children}
    </section>
  );
}
