import { cn } from "@/lib/utils";
import { districts, rivers, type District } from "@/data/karnataka";
import { useApp } from "@/lib/app-state";
import { riskCssVar, riskStyles } from "@/components/risk";
import { geoMercator, geoPath } from "d3-geo";
import karnatakaGeoJSON from "@/data/karnataka.json";

const W = 420;
const H = 500;

const projection = geoMercator().fitSize(
  [W - 24, H - 24],
  karnatakaGeoJSON as any,
);

const pathGenerator = geoPath(projection);

const px = (lon: number) => projection([lon, 0])?.[0] ?? 0;
const py = (lat: number) => projection([0, lat])?.[1] ?? 0;

const toPoints = (pts: [number, number][]) =>
  pts
    .map(([lon, lat]) => {
      const p = projection([lon, lat]);
      return p ? `${p[0]},${p[1]}` : "";
    })
    .filter(Boolean)
    .join(" ");

const labelOffsets: Record<string, { x: number; y: number }> = {
  // North
  kalaburagi: { x: 0, y: -2 },
  raichur: { x: 0, y: -2 },
  belagavi: { x: 0, y: -2 },

  // Central
  chitradurga: { x: 0, y: -2 },
  shivamogga: { x: -5, y: -10 },
  chikkamagaluru: { x: 0, y: -4 },

  // Southwest
  udupi: { x: 0, y: -2 },
  "dakshina-kannada": { x: -8, y: -2 },
  kodagu: { x: 0, y: -4 },
  hassan: { x: 8, y: -4 },
  mysuru: { x: 0, y: -2 },

  // Southeast
  tumakuru: { x: -18, y: -6 },
  "bengaluru-rural": { x: 20, y: -8 },
  "bengaluru-urban": { x: 18, y: 8 },
  kolar: { x: 14, y: -4 },
};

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
    <div
      className={cn(
        "relative w-full overflow-hidden rounded-xl border border-border bg-map-water/25",
        className,
      )}
    >
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-full w-full"
        role="group"
        aria-label={t("home.mapTitle")}
      >
        <path
          d={pathGenerator(karnatakaGeoJSON as any) ?? ""}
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
                  strokeWidth={2.5}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  opacity={0.65}
                />

                {!compact ? (
                  <text
                    x={(projection(r.points[0]!)?.[0] ?? 0) + 4}
                    y={(projection(r.points[0]!)?.[1] ?? 0) - 6}
                    className="fill-muted-foreground text-[8px] italic"
                  >
                    {lang === "kn" ? r.nameKn : r.name}
                  </text>
                ) : null}
              </g>
            ))
          : null}

        {districts.map((d) => {
          const isSelected = d.id === selectedId;
          const projected = projection([d.lon, d.lat]);

          if (!projected) return null;

          const cx = projected[0];
          const cy = projected[1];
          const r = compact ? 7 : 9;

          return (
            <g
              key={d.id}
              role="button"
              tabIndex={0}
              aria-label={`${lang === "kn" ? d.nameKn : d.name}, ${t(
                `risk.${d.risk}`,
              )}, ${d.probability}%`}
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
                <circle
                  cx={cx}
                  cy={cy}
                  r={r + 7}
                  fill={riskCssVar[d.risk]}
                  opacity={0.22}
                />
              ) : null}

              <circle
                cx={cx}
                cy={cy}
                r={r}
                fill={riskCssVar[d.risk]}
                stroke={
                  isSelected
                    ? "var(--color-foreground)"
                    : "var(--color-card)"
                }
                strokeWidth={isSelected ? 2.5 : 1.5}
              />

              {!compact ? (
                <text
                  x={cx + (labelOffsets[d.id]?.x ?? 0)}
                  y={cy - r - 2 + (labelOffsets[d.id]?.y ?? 0)}
                  textAnchor="middle"
                  className={cn(
                    "text-[10px]",
                    isSelected
                      ? "fill-foreground font-semibold"
                      : "fill-foreground/75",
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