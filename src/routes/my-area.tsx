import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { MapPin } from "lucide-react";

import { AppShell } from "@/components/app-shell";
import { LocationDialog } from "@/components/location-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  fetchEnvironmentalData,
  type EnvironmentalData,
  type EnvironmentalReading,
} from "@/lib/environment-api";
import { useApp } from "@/lib/app-state";

export const Route = createFileRoute("/my-area")({
  head: () => ({
    meta: [
      { title: "My Area Flood Status — Karnataka Flood Watch" },
      {
        name: "description",
        content: "Verified local flood-risk and environmental information is not available yet.",
      },
      { property: "og:title", content: "My Area Flood Status" },
      {
        property: "og:description",
        content: "Current status for your selected place.",
      },
    ],
  }),
  component: MyAreaPage,
});

function MyAreaPage() {
  const { t, selectedDistrict, locationLabel } = useApp();
  const selectedDistrictId = selectedDistrict?.id ?? null;
  const [environment, setEnvironment] = useState<EnvironmentalData | null>(null);
  const [loadState, setLoadState] = useState<"idle" | "loading" | "error" | "ready">("idle");
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    if (!selectedDistrictId) {
      setEnvironment(null);
      setLoadState("idle");
      return;
    }

    const controller = new AbortController();
    setEnvironment(null);
    setLoadState("loading");
    fetchEnvironmentalData(selectedDistrictId, controller.signal)
      .then((data) => {
        if (data.district_id !== selectedDistrictId) {
          throw new Error("Backend returned a different district.");
        }
        setEnvironment(data);
        setLoadState("ready");
      })
      .catch(() => {
        if (!controller.signal.aborted) setLoadState("error");
      });

    return () => controller.abort();
  }, [selectedDistrictId, retryCount]);

  if (!selectedDistrict) {
    return (
      <AppShell>
        <div className="space-y-6">
          <header>
            <h1 className="text-2xl font-semibold sm:text-3xl">{t("area.title")}</h1>
            <p className="mt-1 text-muted-foreground">{t("home.chooseArea")}</p>
          </header>
          <Card>
            <CardContent className="flex flex-wrap items-center justify-between gap-4 pt-6">
              <p>{t("home.chooseArea")}</p>
              <LocationDialog
                trigger={
                  <Button variant="outline" className="min-h-11">
                    {t("area.change")}
                  </Button>
                }
              />
            </CardContent>
          </Card>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <header className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold sm:text-3xl">{t("area.title")}</h1>
            <p className="mt-1 flex items-center gap-1.5 text-lg">
              <MapPin className="size-5 text-primary" aria-hidden="true" />
              {locationLabel}
            </p>
          </div>
          <LocationDialog
            trigger={
              <Button variant="outline" className="min-h-11">
                {t("area.change")}
              </Button>
            }
          />
        </header>

        <section aria-live="polite" className="space-y-4">
          <h2 className="text-xl font-semibold">{t("area.environmentTitle")}</h2>
          <p className="text-sm text-muted-foreground">{t("area.environmentDisclaimer")}</p>
          {loadState === "loading" && (
            <Card>
              <CardContent className="pt-6 text-muted-foreground">
                {t("area.loadingReadings")}
              </CardContent>
            </Card>
          )}
          {loadState === "error" && (
            <Card>
              <CardContent className="flex flex-wrap items-center justify-between gap-4 pt-6">
                <p className="text-muted-foreground">{t("area.loadError")}</p>
                <Button variant="outline" onClick={() => setRetryCount((count) => count + 1)}>
                  {t("area.retryReadings")}
                </Button>
              </CardContent>
            </Card>
          )}
          {loadState === "ready" && environment && (
            <div className="grid gap-4 lg:grid-cols-2">
              <EnvironmentalReadingCard
                title={t("area.precipitation")}
                reading={environment.precipitation}
                t={t}
                kind="precipitation"
                onRetry={() => setRetryCount((count) => count + 1)}
              />
              <EnvironmentalReadingCard
                title={t("area.riverLevel")}
                reading={environment.river_level}
                t={t}
                kind="river"
              />
              <Card className="lg:col-span-2">
                <CardContent className="space-y-2 pt-6 text-sm text-muted-foreground">
                  <p>{t("area.pointDisclaimer")}</p>
                  <p>{t("area.pointMethod")}</p>
                  {environment.representative_point.crosswalk_note && (
                    <p>{t("area.provisionalPointCrosswalk")}</p>
                  )}
                  <p>
                    {environment.representative_point.latitude.toFixed(4)}, {" "}
                    {environment.representative_point.longitude.toFixed(4)} ·{" "}
                    {environment.representative_point.source_feature_name} ·{" "}
                    {environment.representative_point.geography_version}
                  </p>
                  <p>
                    <a href="/data/karnataka-district-boundaries.geojson" className="underline">
                      District GeoJSON
                    </a>
                    {" · "}
                    <a href="/data/karnataka-district-boundaries.md" className="underline">
                      Source and version
                    </a>
                    {" · © "}
                    <a
                      href="https://www.openstreetmap.org/copyright"
                      target="_blank"
                      rel="noreferrer"
                      className="underline"
                    >
                      OpenStreetMap contributors
                    </a>
                    {" · "}
                    <a
                      href="https://opendatacommons.org/licenses/odbl/1-0/"
                      target="_blank"
                      rel="noreferrer"
                      className="underline"
                    >
                      ODbL 1.0
                    </a>
                  </p>
                </CardContent>
              </Card>
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}

function EnvironmentalReadingCard({
  title,
  reading,
  t,
  kind,
  onRetry,
}: {
  title: string;
  reading: EnvironmentalReading;
  t: (key: string, vars?: Record<string, string | number>) => string;
  kind: "precipitation" | "river";
  onRetry?: () => void;
}) {
  const statusKey = {
    available: "area.statusAvailable",
    stale: "area.statusStale",
    unavailable: "area.statusUnavailable",
    unverified: "area.statusUnverified",
    error: "area.statusError",
  }[reading.status];
  const validTime = reading.valid_time
    ? reading.time_zone === "UTC"
      ? `${new Date(reading.valid_time).toLocaleString(undefined, { timeZone: "UTC" })} UTC`
      : kind === "river" && reading.time_zone === null
        ? `${reading.valid_time} (${t("area.timeZoneUnknown")})`
        : reading.valid_time
    : null;
  const retrievedTime = new Date(reading.retrieved_at).toLocaleString(undefined, {
    timeZone: "UTC",
  });

  return (
    <Card>
      <CardHeader>
        <p className="text-sm text-muted-foreground">{t(statusKey)}</p>
        <CardTitle className="text-lg">{title}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {reading.value !== null && reading.value !== undefined && reading.unit ? (
          <p className="text-3xl font-semibold tabular-nums">
            {reading.value.toFixed(1)} {reading.unit}
          </p>
        ) : (
          <p className="text-muted-foreground">
            {reading.status === "unavailable"
              ? t("area.noStation")
              : reading.status === "unverified"
                ? t("area.riverUnverified")
                : t("area.providerError")}
          </p>
        )}
        {kind === "precipitation" && (
          <p className="text-sm text-muted-foreground">{t("area.modelEstimate")}</p>
        )}
        {kind === "precipitation" && reading.status === "error" && onRetry && (
          <Button type="button" variant="outline" onClick={onRetry}>
            {t("area.retryReadings")}
          </Button>
        )}
        {reading.station && (
          <div className="text-sm text-muted-foreground">
            <p>{reading.station.name}{reading.station.river ? ` · ${reading.station.river}` : ""}</p>
            <p>
              {reading.station.district} · {reading.station.latitude.toFixed(4)},{" "}
              {reading.station.longitude.toFixed(4)}
            </p>
          </div>
        )}
        <div className="space-y-1 text-sm text-muted-foreground">
          {validTime && <p>{t("area.validTime")}: {validTime}</p>}
          <p>
            {t("area.retrievedTime")}: {retrievedTime} UTC
          </p>
          <p>
            {t("common.source")}: {" "}
            <a href={reading.source_url} target="_blank" rel="noreferrer" className="underline">
              {reading.source}
            </a>
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
