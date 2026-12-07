import { useEffect, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { MapPin, Search } from "lucide-react";
import { toast } from "sonner";

import { AppShell } from "@/components/app-shell";
import { KarnatakaMap } from "@/components/karnataka-map";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { karnatakaDistricts, type KarnatakaDistrict } from "@/data/karnataka-districts";
import {
  fetchEnvironmentalData,
  type EnvironmentalData,
  type EnvironmentalReading,
} from "@/lib/environment-api";
import { useApp } from "@/lib/app-state";

export const Route = createFileRoute("/risk-map")({
  head: () => ({
    meta: [
      { title: "Karnataka District Map — Flood Watch" },
      {
        name: "description",
        content:
          "Explore Karnataka district boundaries and selected-area weather or river readings. These points do not establish district-wide flood risk.",
      },
      { property: "og:title", content: "Karnataka District Map" },
      {
        property: "og:description",
        content:
          "Select a district to view available weather or river readings for representative points. These readings do not establish district-wide flood risk.",
      },
    ],
  }),
  component: RiskMapPage,
});

function RiskMapPage() {
  const { t, lang, selectedDistrict, setLocation } = useApp();
  const [selected, setSelected] = useState<KarnatakaDistrict | null>(selectedDistrict);
  const [query, setQuery] = useState("");
  const [environment, setEnvironment] = useState<EnvironmentalData | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [retry, setRetry] = useState(0);

  const matchingDistricts = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase();
    if (!normalized) return [];
    return karnatakaDistricts
      .filter((district) =>
        `${district.name} ${district.nameKn ?? ""}`.toLocaleLowerCase().includes(normalized),
      )
      .slice(0, 6);
  }, [query]);

  useEffect(() => {
    setSelected(selectedDistrict);
  }, [selectedDistrict]);

  useEffect(() => {
    if (!selected) {
      setEnvironment(null);
      setLoading(false);
      setLoadError(false);
      return;
    }
    const controller = new AbortController();
    setEnvironment(null);
    setLoading(true);
    setLoadError(false);
    fetchEnvironmentalData(selected.id, controller.signal)
      .then((result) => {
        if (result.district_id !== selected.id) throw new Error("District mismatch");
        setEnvironment(result);
      })
      .catch(() => {
        if (!controller.signal.aborted) setLoadError(true);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [selected?.id, retry]);

  const chooseDistrict = (district: KarnatakaDistrict) => {
    setSelected(district);
    setQuery("");
  };

  const displayName = (district: KarnatakaDistrict) =>
    lang === "kn" ? (district.nameKn ?? district.name) : district.name;
  const selectedEnvironment = environment?.district_id === selected?.id ? environment : null;

  const readingValue = (reading: EnvironmentalReading) => {
    if (reading.status === "available" && typeof reading.value === "number" && reading.unit) {
      return `${reading.value} ${reading.unit}`;
    }
    if (reading.status === "stale") return t("area.statusStale");
    if (reading.status === "unverified") return t("area.statusUnverified");
    if (reading.status === "error") return t("area.statusError");
    return t("area.statusUnavailable");
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <header className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold sm:text-3xl">{t("map.title")}</h1>
            <p className="mt-1 max-w-2xl text-muted-foreground">{t("map.subtitle")}</p>
          </div>
        </header>

        <div className="grid min-w-0 gap-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
          <Card className="min-w-0">
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
              <CardTitle className="text-lg">
                {t("map.districts")}: {karnatakaDistricts.length}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="relative">
                <label htmlFor="district-map-search" className="sr-only">
                  {t("map.searchDistrict")}
                </label>
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <Input
                    id="district-map-search"
                    type="search"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder={t("map.searchDistrict")}
                    autoComplete="off"
                    className="min-h-11 pl-9"
                  />
                </div>
                {query.trim() && (
                  <ul
                    aria-live="polite"
                    className="absolute z-20 mt-1 max-h-56 w-full overflow-y-auto rounded-md border bg-popover p-1 shadow-md"
                  >
                    {matchingDistricts.length ? (
                      matchingDistricts.map((district) => (
                        <li key={district.id}>
                          <button
                            type="button"
                            className="w-full rounded-sm px-3 py-2 text-left text-sm hover:bg-accent focus-visible:bg-accent focus-visible:outline-none"
                            onClick={() => chooseDistrict(district)}
                          >
                            {displayName(district)}
                          </button>
                        </li>
                      ))
                    ) : (
                      <li className="px-3 py-2 text-sm text-muted-foreground">
                        {t("map.noDistrictMatch")}
                      </li>
                    )}
                  </ul>
                )}
              </div>
              <KarnatakaMap
                selectedId={selected?.id ?? ""}
                onSelect={chooseDistrict}
                ariaLabel={t("map.title")}
                environmentalData={selectedEnvironment}
                className="aspect-[5/6] sm:aspect-[4/3] lg:aspect-[4/5]"
              />
              <div
                className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted-foreground"
                aria-label={t("map.mapKey")}
              >
                <span className="inline-flex items-center gap-2">
                  <span
                    className="size-3 rounded-sm border-2 border-primary bg-primary/40"
                    aria-hidden="true"
                  />
                  {t("map.selectedKey")}
                </span>
                <span className="inline-flex items-center gap-2">
                  <span
                    className="size-3 rounded-full border-2 border-sky-700 bg-sky-200"
                    aria-hidden="true"
                  />
                  {t("map.rainPointKey")}
                </span>
                <span className="inline-flex items-center gap-2">
                  <span
                    className="size-3 rounded-full border-2 border-amber-700 bg-amber-200"
                    aria-hidden="true"
                  />
                  {t("map.stationPointKey")}
                </span>
              </div>
            </CardContent>
          </Card>

          <Card className="min-w-0">
            {selected ? (
              <>
                <CardHeader className="min-w-0 gap-1">
                  <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                    <MapPin className="size-4 text-primary" aria-hidden="true" />
                    {t("common.district")}
                  </p>
                  <CardTitle className="min-w-0 break-words text-2xl [overflow-wrap:anywhere]">
                    {lang === "kn" ? (selected.nameKn ?? selected.name) : selected.name}
                  </CardTitle>
                </CardHeader>
                <CardContent className="min-w-0 space-y-4">
                  <section className="min-w-0 space-y-2" aria-live="polite">
                    <h2 className="font-medium">{t("area.environmentTitle")}</h2>
                    <p className="break-words text-xs text-muted-foreground [overflow-wrap:anywhere]">
                      {t("area.environmentDisclaimer")}
                    </p>
                    {loading && (
                      <p className="text-sm text-muted-foreground">{t("area.loadingReadings")}</p>
                    )}
                    {loadError && (
                      <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 rounded-md border border-destructive/40 p-3 text-sm">
                        <span className="min-w-0 flex-1 break-words [overflow-wrap:anywhere]">
                          {t("area.loadError")}
                        </span>
                        <Button
                          variant="outline"
                          size="sm"
                          className="max-w-full whitespace-normal text-center"
                          onClick={() => setRetry((value) => value + 1)}
                        >
                          {t("area.retryReadings")}
                        </Button>
                      </div>
                    )}
                    {selectedEnvironment && (
                      <div className="min-w-0 space-y-3 rounded-lg border p-3 text-sm">
                        <ReadingSummary
                          title={t("area.precipitation")}
                          reading={selectedEnvironment.precipitation}
                          value={readingValue(selectedEnvironment.precipitation)}
                          lang={lang}
                          t={t}
                        />
                        <ReadingSummary
                          title={t("area.riverLevel")}
                          reading={selectedEnvironment.river_level}
                          value={readingValue(selectedEnvironment.river_level)}
                          lang={lang}
                          t={t}
                        />
                        <p className="break-words text-xs text-muted-foreground [overflow-wrap:anywhere]">
                          {t("area.pointDisclaimer")}
                        </p>
                      </div>
                    )}
                  </section>
                  <Button
                    variant="outline"
                    className="min-h-11 max-w-full whitespace-normal text-center"
                    onClick={() => {
                      setLocation({ districtId: selected.id });
                      toast.success(t("map.setAsMyArea"));
                    }}
                  >
                    {t("map.setAsMyArea")}
                  </Button>
                </CardContent>
              </>
            ) : (
              <CardContent className="pt-6">
                <p className="text-muted-foreground">{t("map.selectPrompt")}</p>
              </CardContent>
            )}
          </Card>
        </div>
      </div>
    </AppShell>
  );
}

function ReadingSummary({
  title,
  reading,
  value,
  lang,
  t,
}: {
  title: string;
  reading: EnvironmentalReading;
  value: string;
  lang: "en" | "kn";
  t: (key: string) => string;
}) {
  const retrievedAt = Number.isNaN(Date.parse(reading.retrieved_at))
    ? null
    : new Intl.DateTimeFormat(lang === "kn" ? "kn-IN" : "en-IN", {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(new Date(reading.retrieved_at));
  return (
    <div className="flex min-w-0 items-start justify-between gap-3 border-b pb-2 last:border-0 last:pb-0">
      <div className="min-w-0 flex-1 break-words [overflow-wrap:anywhere]">
        <p className="break-words font-medium [overflow-wrap:anywhere]">{title}</p>
        {reading.station && (
          <p className="break-words text-xs text-muted-foreground [overflow-wrap:anywhere]">
            {reading.station.name}
            {reading.station.river ? ` · ${reading.station.river}` : ""}
          </p>
        )}
        {reading.status === "unverified" && (
          <p className="mt-1 break-words text-xs text-muted-foreground [overflow-wrap:anywhere]">
            {t("area.riverUnverified")}
          </p>
        )}
        {retrievedAt && (
          <p className="mt-1 break-words text-xs text-muted-foreground [overflow-wrap:anywhere]">
            {t("area.retrievedTime")}: {retrievedAt}
          </p>
        )}
      </div>
      <div className="max-w-[45%] shrink text-right">
        <p className="break-words [overflow-wrap:anywhere]">{value}</p>
        {reading.source_url && (
          <a
            href={reading.source_url}
            target="_blank"
            rel="noreferrer"
            className="break-words text-xs text-primary underline underline-offset-2 [overflow-wrap:anywhere]"
          >
            {reading.source}
          </a>
        )}
      </div>
    </div>
  );
}
