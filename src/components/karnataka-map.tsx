import { cn } from "@/lib/utils";
import { districts, karnatakaOutline, rivers, type District } from "@/data/karnataka";
import { useApp } from "@/lib/app-state";
import { riskCssVar, riskStyles } from "@/components/risk";

const W = 420;
const H = 500;
const LON_MIN = 73.7;
const LON_MAX = 79.0;
const LAT_MIN = 11.3;
const LAT_MAX = 18.8;

const px = (lon: number) => ((lon - LON_MIN) / (LON_MAX - LON_MIN)) * W;
const py = (lat: number) => ((LAT_MAX - lat) / (LAT_MAX - LAT_MIN)) * H;
const toPoints = (pts: [number, number][]) => pts.map(([lon, lat]) => `${px(lon)},${py(lat)}`).join(" ");

export function KarnatakaMap({
  selectedId,
  onSelect,
  showRivers = true,
  className,
  compact = false,
}: {
  selectedId?: string;
  onSelect?: (d: District) => void;
  showRivers?: boolean;
  className?: string;
  compact?: boolean;
}) {
  const { lang, t } = useApp();

  return (
    <div className={cn("relative w-full overflow-hidden rounded-xl border border-border bg-map-water/25", className)}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-full w-full"
        role="group"
        aria-label={t("home.mapTitle")}
      >
        <polygon
          points={toPoints(karnatakaOutline)}
          fill="var(--map-land)"
          stroke="var(--color-border)"
          strokeWidth={2}
        />
        {showRivers
          ? rivers.map((r) => (
              <g key={r.name}>
                <polyline
                  points={toPoints(r.points)}
                  fill="none"
                  stroke="var(--map-water)"
                  strokeWidth={3.5}
                  strokeLinecap="round"
                />
                {!compact ? (
                  <text
                    x={px(r.points[0]![0]) + 4}
                    y={py(r.points[0]![1]) - 6}
                    className="fill-muted-foreground text-[9px]"
                  >
                    {lang === "kn" ? r.nameKn : r.name}
                  </text>
                ) : null}
              </g>
            ))
          : null}

        {districts.map((d) => {
          const isSelected = d.id === selectedId;
          const cx = px(d.lon);
          const cy = py(d.lat);
          const r = compact ? 7 : 9;
          return (
            <g
              key={d.id}
              role="button"
              tabIndex={0}
              aria-label={`${lang === "kn" ? d.nameKn : d.name}, ${t(`risk.${d.risk}`)}, ${d.probability}%`}
              aria-pressed={isSelected}
              className="cursor-pointer outline-none focus-visible:opacity-80"
              onClick={() => onSelect?.(d)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onSelect?.(d);
                }
              }}
            >
              {isSelected ? (
                <circle cx={cx} cy={cy} r={r + 7} fill={riskCssVar[d.risk]} opacity={0.22} />
              ) : null}
              <circle
                cx={cx}
                cy={cy}
                r={r}
                fill={riskCssVar[d.risk]}
                stroke={isSelected ? "var(--color-foreground)" : "var(--color-card)"}
                strokeWidth={isSelected ? 2.5 : 1.5}
              />
              {!compact ? (
                <text
                  x={cx}
                  y={cy - r - 5}
                  textAnchor="middle"
                  className={cn(
                    "text-[10px]",
                    isSelected ? "fill-foreground font-semibold" : "fill-foreground/75",
                  )}
                >
                  {lang === "kn" ? d.nameKn : d.name}
                </text>
              ) : null}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export function RiskLegend({ className }: { className?: string }) {
  const { t } = useApp();
  const levels = ["LOW", "MODERATE", "HIGH", "CRITICAL"] as const;
  return (
    <ul className={cn("flex flex-wrap gap-x-5 gap-y-2", className)}>
      {levels.map((l) => (
        <li key={l} className="flex items-center gap-2 text-sm">
          <span aria-hidden="true">{riskStyles[l].emoji}</span>
          <span className="font-medium">{t(`risk.short.${l}`)}</span>
        </li>
      ))}
    </ul>
  );
}
