"use client";

import type { LucideIcon } from "lucide-react";

export function MiniSparkline({
  values,
  color = "#647CFF",
}: {
  values: number[];
  color?: string;
}) {
  const safe = values.length > 1 ? values : [1, 2, 1.5, 2.8, 2.4, 3.6];
  const max = Math.max(...safe, 1);
  const min = Math.min(...safe, 0);
  const span = max - min || 1;
  const points = safe
    .map((v, idx) => {
      const x = (idx / (safe.length - 1)) * 100;
      const y = 30 - ((v - min) / span) * 24;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <svg viewBox="0 0 100 34" className="h-8 w-20 overflow-visible" aria-hidden="true">
      <polyline
        fill="none"
        stroke={color}
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={points}
      />
    </svg>
  );
}

export function GlassStatCard({
  label,
  value,
  subtext,
  icon: Icon,
  accent = "#647CFF",
  sparkValues = [2, 3, 2.5, 4.2, 3.8, 5.2],
  href,
}: {
  label: string;
  value: string;
  subtext?: string;
  icon: LucideIcon;
  accent?: string;
  sparkValues?: number[];
  href?: string;
}) {
  const content = (
    <div className="glass-surface glass-hover animate-glass-in flex h-full flex-col justify-between p-5">
      <div className="relative z-10 flex items-start justify-between gap-2">
        <div
          className="flex h-10 w-10 items-center justify-center rounded-2xl border border-white/70 shadow-sm dark:border-white/15"
          style={{ backgroundColor: `${accent}1F`, color: accent }}
        >
          <Icon className="h-5 w-5" />
        </div>
        <MiniSparkline values={sparkValues} color={accent} />
      </div>

      <div className="relative z-10 mt-4">
        <p className="text-xs font-medium text-ink-secondary dark:text-slate-400">
          {label}
        </p>
        <p className="mt-1 text-2xl font-bold tracking-tight text-ink-primary dark:text-white">
          {value}
        </p>
        {subtext && (
          <p className="mt-1 text-[11px] font-medium text-ink-secondary dark:text-slate-400">
            {subtext}
          </p>
        )}
      </div>
    </div>
  );

  if (href) {
    return (
      <a href={href} className="block h-full">
        {content}
      </a>
    );
  }
  return content;
}

export function AmbientBackdrop() {
  return (
    <div className="no-print pointer-events-none fixed inset-0 -z-10 overflow-hidden" aria-hidden="true">
      <div className="animate-ambient-float absolute -left-24 -top-24 h-96 w-96 rounded-full bg-[#A8B8FF]/35 blur-3xl dark:bg-[#647CFF]/20" />
      <div
        className="animate-ambient-float absolute -right-24 top-20 h-[28rem] w-[28rem] rounded-full bg-[#D9CCFF]/35 blur-3xl dark:bg-violet-600/15"
        style={{ animationDelay: "-5s" }}
      />
      <div
        className="animate-ambient-float absolute bottom-0 left-1/3 h-80 w-80 rounded-full bg-[#647CFF]/20 blur-3xl dark:bg-[#27B985]/12"
        style={{ animationDelay: "-10s" }}
      />
    </div>
  );
}
