import { useEffect, useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import { karnatakaDistricts, type KarnatakaDistrict } from "@/data/karnataka-districts";
import { useApp } from "@/lib/app-state";
import type { EnvironmentalData } from "@/lib/environment-api";
import { geoMercator, geoPath, type GeoPermissibleObjects } from "d3-geo";

const W = 420;
const H = 500;
const GEOJSON_URL = "/data/karnataka-district-boundaries.geojson";

type DistrictFeature = {
  type: "Feature";
  properties: { name: string; state?: string };
  geometry:
    | { type: "Polygon"; coordinates: number[][][] }
    | { type: "MultiPolygon"; coordinates: number[][][][] };
};

type DistrictCollection = {
  type: "FeatureCollection";
  features: DistrictFeature[];
};

// Explicit source-name crosswalk. Bengaluru North -> Bengaluru Rural is
// provisional for this map source and does not assert an official rename.
const sourceNameToCatalogId: Record<string, string> = {
  Bagalkote: "bagalkote",
  Ballari: "ballari",
  Belagavi: "belagavi",
  "Bengaluru North": "bengaluru-rural",
  "Bengaluru South": "bengaluru-south",
  "Bengaluru Urban": "bengaluru-urban",
  Bidar: "bidar",
  Chamarajanagar: "chamarajanagar",
  Chikkaballapura: "chikkaballapur",
  Chikkamagaluru: "chikkamagaluru",
  Chitradurga: "chitradurga",
  Coorg: "kodagu",
  "Dakshina Kannada": "dakshina-kannada",
  Davanagere: "davanagere",
  Dharwad: "dharwad",
  Gadag: "gadag",
  Hassan: "hassan",
  Haveri: "haveri",
  Kalaburagi: "kalaburagi",
  Kolar: "kolar",
  Koppal: "koppal",
  Mandya: "mandya",
  "Mysuru District": "mysuru",
  Raichur: "raichur",
  Shimoga: "shivamogga",
  Tumakuru: "tumakuru",
  Udupi: "udupi",
  "Uttara Kannada": "uttara-kannada",
  Vijayanagara: "vijayanagara",
  Vijayapura: "vijayapura",
  Yadgir: "yadgiri",
};

const catalogById = new Map(karnatakaDistricts.map((district) => [district.id, district]));
const roundMapCoordinate = (value: number) => Number(value.toFixed(3));

function normalizeRingWinding(rings: number[][][]) {
  return rings.map((ring, index) => {
    let signedArea = 0;
    for (let point = 0; point < ring.length - 1; point += 1) {
      const current = ring[point]!;
      const next = ring[point + 1]!;
      signedArea += current[0]! * next[1]! - next[0]! * current[1]!;
    }

    // D3's spherical path expects exterior rings clockwise and holes counterclockwise.
    const wantsCounterClockwise = index > 0;
    return signedArea > 0 === wantsCounterClockwise ? ring : [...ring].reverse();
  });
}

function normalizeForMap(collection: DistrictCollection): DistrictCollection {
  return {
    ...collection,
    features: collection.features.map((feature) => ({
      ...feature,
      geometry:
        feature.geometry.type === "Polygon"
          ? {
              ...feature.geometry,
              coordinates: normalizeRingWinding(feature.geometry.coordinates),
            }
          : {
              ...feature.geometry,
              coordinates: feature.geometry.coordinates.map(normalizeRingWinding),
            },
    })),
  };
}

export function KarnatakaMap({
  selectedId,
  onSelect,
  ariaLabel,
  className,
  environmentalData,
}: {
  selectedId?: string;
  onSelect?: (district: KarnatakaDistrict) => void;
  ariaLabel?: string;
  className?: string;
  environmentalData?: EnvironmentalData | null;
}) {
  const { lang, t } = useApp();
  const [geoJSON, setGeoJSON] = useState<DistrictCollection | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch(GEOJSON_URL, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error("District boundary data is unavailable");
        return response.json() as Promise<DistrictCollection>;
      })
      .then((collection) => {
        if (collection.type === "FeatureCollection" && Array.isArray(collection.features)) {
          setGeoJSON(normalizeForMap(collection));
        }
      })
      .catch(() => {
        // Keep the neutral map empty if its public boundary asset cannot load.
      });
    return () => controller.abort();
  }, []);

  const projection = useMemo(
    () =>
      geoJSON
        ? geoMercator().fitSize([W - 24, H - 24], geoJSON as unknown as GeoPermissibleObjects)
        : null,
    [geoJSON],
  );
  const pathGenerator = useMemo(
    () => (projection ? geoPath(projection).digits(3) : null),
    [projection],
  );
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
        aria-label={ariaLabel ?? t("home.mapTitle")}
      >
        {geoJSON && projection && pathGenerator
          ? geoJSON.features.map((feature, index) => {
              const districtId = sourceNameToCatalogId[feature.properties.name];
              const district = districtId ? catalogById.get(districtId) : undefined;
              const selected = district?.id === selectedId;
              const hovered = district?.id === hoveredId;
              const displayName = district
                ? lang === "kn"
                  ? (district.nameKn ?? district.name)
                  : district.name
                : feature.properties.name;
              const featurePath = pathGenerator(feature as unknown as GeoPermissibleObjects) ?? "";

              return (
                <path
                  key={`${feature.properties.name}-${index}`}
                  d={featurePath}
                  fill={selected || hovered ? "var(--color-primary)" : "var(--map-land)"}
                  fillOpacity={selected ? 0.48 : hovered ? 0.2 : 1}
                  stroke={selected || hovered ? "var(--color-primary)" : "var(--color-border)"}
                  strokeWidth={selected ? 1.8 : hovered ? 1.3 : 0.8}
                  role={district ? "button" : undefined}
                  tabIndex={district ? 0 : undefined}
                  aria-label={district ? `${displayName}, ${t("map.selectPrompt")}` : undefined}
                  aria-pressed={district ? selected : undefined}
                  className={
                    district
                      ? "cursor-pointer outline-none transition-[fill,stroke,fill-opacity] duration-150 focus-visible:opacity-75"
                      : undefined
                  }
                  onClick={district ? () => onSelect?.(district) : undefined}
                  onMouseEnter={district ? () => setHoveredId(district.id) : undefined}
                  onMouseLeave={district ? () => setHoveredId(null) : undefined}
                  onFocus={district ? () => setHoveredId(district.id) : undefined}
                  onBlur={district ? () => setHoveredId(null) : undefined}
                  onKeyDown={
                    district
                      ? (event) => {
                          if (event.key === "Enter" || event.key === " ") {
                            event.preventDefault();
                            onSelect?.(district);
                          }
                        }
                      : undefined
                  }
                >
                  <title>{displayName}</title>
                </path>
              );
            })
          : null}

        {environmentalData &&
          projection &&
          (() => {
            const representative = projection([
              environmentalData.representative_point.longitude,
              environmentalData.representative_point.latitude,
            ]);
            const station = environmentalData.river_level.station;
            const stationPoint = station ? projection([station.longitude, station.latitude]) : null;
            return (
              <g aria-label={t("map.dataPoints")} pointerEvents="none">
                {representative && (
                  <g>
                    <title>{t("map.rainPointKey")}</title>
                    <circle
                      cx={representative[0]}
                      cy={representative[1]}
                      r="8"
                      fill="var(--color-background)"
                      stroke="#0369a1"
                      strokeWidth="2"
                    />
                    <circle cx={representative[0]} cy={representative[1]} r="3" fill="#0369a1" />
                  </g>
                )}
                {stationPoint && (
                  <g>
                    <title>{`${station?.name ?? t("map.stationPointKey")}${station?.river ? ` · ${station.river}` : ""}`}</title>
                    <circle
                      cx={stationPoint[0]}
                      cy={stationPoint[1]}
                      r="7"
                      fill="var(--color-background)"
                      stroke="var(--color-warning, #b45309)"
                      strokeWidth="2"
                    />
                    <circle
                      cx={stationPoint[0]}
                      cy={stationPoint[1]}
                      r="2.5"
                      fill="var(--color-warning, #b45309)"
                    />
                  </g>
                )}
              </g>
            );
          })()}
      </svg>
      <p className="border-t border-border/70 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
        ©{" "}
        <a className="underline underline-offset-2" href="https://www.openstreetmap.org/copyright">
          OpenStreetMap contributors
        </a>
        <span aria-hidden="true"> · </span>
        <a
          className="underline underline-offset-2"
          href="https://opendatacommons.org/licenses/odbl/1-0/"
        >
          ODbL 1.0
        </a>
        <span aria-hidden="true"> · </span>
        <a className="underline underline-offset-2" href={GEOJSON_URL} download>
          GeoJSON
        </a>
        <span aria-hidden="true"> · </span>
        <a className="underline underline-offset-2" href="/data/karnataka-district-boundaries.md">
          Source and version
        </a>
      </p>
    </div>
  );
}
