import { ArrowDownRight, ArrowRight, ArrowUpRight } from "lucide-react";

import { cn } from "@/lib/utils";
import type { RiskLevel, Trend } from "@/data/karnataka-demo-data";
import { useApp } from "@/lib/app-state";

export const riskStyles: Record<
  RiskLevel,
  { chip: string; text: string; bar: string; dot: string; emoji: string }
> = {
  LOW: {
    chip: "bg-risk-low-soft text-risk-low border-risk-low/35",
    text: "text-risk-low",
    bar: "bg-risk-low",
    dot: "bg-risk-low",
    emoji: "🟢",
  },
  MODERATE: {
    chip: "bg-risk-moderate-soft text-risk-moderate border-risk-moderate/35",
    text: "text-risk-moderate",
    bar: "bg-risk-moderate",
    dot: "bg-risk-moderate",
    emoji: "🟡",
  },
  HIGH: {
    chip: "bg-risk-high-soft text-risk-high border-risk-high/35",
    text: "text-risk-high",
    bar: "bg-risk-high",
    dot: "bg-risk-high",
    emoji: "🟠",
  },
  CRITICAL: {
    chip: "bg-risk-critical-soft text-risk-critical border-risk-critical/35",
    text: "text-risk-critical",
    bar: "bg-risk-critical",
    dot: "bg-risk-critical",
    emoji: "🔴",
  },
};

export const riskCssVar: Record<RiskLevel, string> = {
  LOW: "var(--risk-low)",
  MODERATE: "var(--risk-moderate)",
  HIGH: "var(--risk-high)",
  CRITICAL: "var(--risk-critical)",
};

export function RiskBadge({
  level,
  short = false,
  className,
  size = "md",
}: {
  level: RiskLevel;
  short?: boolean;
  className?: string;
  size?: "sm" | "md" | "lg";
}) {
  const { t } = useApp();
  const s = riskStyles[level];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 rounded-full border font-semibold uppercase tracking-wide",
        size === "sm" && "px-2.5 py-0.5 text-xs",
        size === "md" && "px-3 py-1 text-sm",
        size === "lg" && "px-4 py-1.5 text-base",
        s.chip,
        className,
      )}
    >
      <span className={cn("size-2.5 shrink-0 rounded-full", s.dot)} aria-hidden="true" />
      {t(short ? `risk.short.${level}` : `risk.${level}`)}
    </span>
  );
}

export function TrendPill({ trend, className }: { trend: Trend; className?: string }) {
  const { t } = useApp();
  const Icon =
    trend === "increasing" ? ArrowUpRight : trend === "decreasing" ? ArrowDownRight : ArrowRight;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary px-2.5 py-1 text-xs font-medium text-secondary-foreground",
        className,
      )}
    >
      <Icon className="size-3.5" aria-hidden="true" />
      {t(`trend.${trend}`)}
    </span>
  );
}

export function ProbabilityBar({
  value,
  level,
  label,
}: {
  value: number;
  level: RiskLevel;
  label?: string;
}) {
  return (
    <div>
      {label ? (
        <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
          <span className="text-muted-foreground">{label}</span>
          <span className="font-semibold tabular-nums">{value}%</span>
        </div>
      ) : null}
      <div
        className="h-2.5 w-full overflow-hidden rounded-full bg-secondary"
        role="meter"
        aria-valuenow={value}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label ?? "value"}
      >
        <div
          className={cn(
            "h-full rounded-full transition-[width] duration-500",
            riskStyles[level].bar,
          )}
          style={{ width: `${Math.max(2, Math.min(100, value))}%` }}
        />
      </div>
    </div>
  );
}

export function DemoTag({ className }: { className?: string }) {
  const { t } = useApp();
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md border border-border bg-secondary px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground",
        className,
      )}
    >
      {t("common.demoBadge")}
    </span>
  );
}
