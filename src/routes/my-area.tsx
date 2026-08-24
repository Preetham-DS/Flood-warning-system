import { createFileRoute, Link } from "@tanstack/react-router";
import { Building2, CloudRain, Droplets, MapPin, Waves } from "lucide-react";

import { AppShell } from "@/components/app-shell";
import { LocationDialog } from "@/components/location-dialog";
import { KarnatakaMap } from "@/components/karnataka-map";
import { DemoTag, ProbabilityBar, RiskBadge, TrendPill, riskStyles } from "@/components/risk";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { alerts, buildTimeline, safeLocations } from "@/data/flood-service";
import { districts } from "@/data/karnataka";
import { useApp } from "@/lib/app-state";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/my-area")({
  head: () => ({
    meta: [
      { title: "My Area Flood Status — Karnataka Flood Watch" },
      {
        name: "description",
        content:
          "Personalised flood status for your Karnataka area: current risk, 6-hour risk timeline, nearby risk areas and emergency locations.",
      },
      { property: "og:title", content: "My Area Flood Status" },
      {
        property: "og:description",
        content: "Track flood risk, rainfall and water levels for your own taluk and village.",
      },
    ],
  }),
  component: MyAreaPage,
});

function MyAreaPage() {
  const { t, lang, district, locationLabel, taluk } = useApp();
  const timeline = buildTimeline(district);
  const nearby = districts
    .filter((d) => d.id !== district.id)
    .map((d) => ({ d, dist: Math.hypot(d.lat - district.lat, d.lon - district.lon) }))
    .sort((a, b) => a.dist - b.dist)
    .slice(0, 4);
  const areaAlerts = alerts.filter((a) => a.districtId === district.id && a.status === "active");
  const shelters = safeLocations.filter((s) => s.districtId === district.id);
  const shownShelters = shelters.length > 0 ? shelters : safeLocations.slice(0, 2);

  return (
    <AppShell>
      <div className="space-y-6">
        <header className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold sm:text-3xl">{t("area.title")}</h1>
            <p className="mt-1 flex items-center gap-1.5 text-lg">
              <MapPin className="size-5 text-primary" aria-hidden="true" />
              📍 {locationLabel}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              {t("common.taluk")}: {taluk}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <DemoTag />
            <LocationDialog
              trigger={<Button variant="outline" className="min-h-11">{t("area.change")}</Button>}
            />
          </div>
        </header>

        <section className={cn("rounded-2xl border p-5", riskStyles[district.risk].chip)}>
          <p className="text-sm font-semibold uppercase tracking-widest">{t("home.currentRisk")}</p>
          <div className="mt-2 flex flex-wrap items-end gap-4">
            <p className="font-display text-4xl font-bold">
              <span aria-hidden="true">{riskStyles[district.risk].emoji}</span>{" "}
              {t(`risk.short.${district.risk}`)}
            </p>
            <p className="text-2xl font-semibold tabular-nums">{district.probability}%</p>
            <TrendPill trend={district.trend} />
          </div>
          <div className="mt-4 max-w-lg">
            <ProbabilityBar value={district.probability} level={district.risk} />
          </div>
        </section>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: CloudRain, k: "cond.rainfall", v: `${district.conditions.rainfallMm} mm` },
            { icon: Waves, k: "cond.waterLevel", v: `${district.conditions.waterLevelM} m` },
            { icon: Droplets, k: "cond.forecast", v: `${district.conditions.forecastRainfallMm} mm` },
            { icon: Droplets, k: "cond.soil", v: `${district.conditions.soilMoisturePct}%` },
          ].map(({ icon: Icon, k, v }) => (
            <div key={k} className="panel-surface p-4">
              <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <Icon className="size-4 text-primary" aria-hidden="true" />
                {t(k)}
              </p>
              <p className="mt-1.5 text-2xl font-semibold tabular-nums">{v}</p>
            </div>
          ))}
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">{t("area.timeline")}</CardTitle>
          </CardHeader>
          <CardContent>
            <ol className="grid gap-3 sm:grid-cols-4">
              {timeline.map((point) => (
                <li
                  key={point.label}
                  className={cn("rounded-xl border p-4", riskStyles[point.risk].chip)}
                >
                  <p className="text-sm font-semibold uppercase tracking-wide">{point.label}</p>
                  <p className="mt-2 flex items-center gap-2 text-xl font-bold">
                    <span aria-hidden="true">{riskStyles[point.risk].emoji}</span>
                    {t(`risk.short.${point.risk}`)}
                  </p>
                  <p className="mt-1 text-sm tabular-nums">{point.probability}%</p>
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>

        <div className="grid gap-5 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">{t("area.nearbyRisk")}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <ul className="space-y-3">
                {nearby.map(({ d }) => (
                  <li key={d.id} className="flex items-center justify-between gap-3">
                    <span className="min-w-0 truncate font-medium">{lang === "kn" ? d.nameKn : d.name}</span>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="tabular-nums text-sm">{d.probability}%</span>
                      <RiskBadge level={d.risk} short size="sm" />
                    </div>
                  </li>
                ))}
              </ul>
              <KarnatakaMap selectedId={district.id} compact className="aspect-[4/3]" />
            </CardContent>
          </Card>

          <div className="space-y-5">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">{t("area.activeAlerts")}</CardTitle>
              </CardHeader>
              <CardContent>
                {areaAlerts.length === 0 ? (
                  <p className="text-muted-foreground">{t("area.noAlerts")}</p>
                ) : (
                  <ul className="space-y-3">
                    {areaAlerts.map((a) => (
                      <li key={a.id} className="rounded-lg border border-border bg-panel p-3">
                        <p className="font-semibold">{t(`sev.${a.severity}`)}</p>
                        <p className="mt-1 text-sm text-muted-foreground">
                          {lang === "kn" ? a.areaKn : a.areaEn} · {a.issuedAt}
                        </p>
                        <p className="mt-2 text-sm" lang={lang}>
                          {t(`sev.body.${a.severity}`)}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
                <Button variant="secondary" className="mt-4 min-h-11" asChild>
                  <Link to="/alerts">{t("nav.alerts")}</Link>
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">{t("area.nearbyEmergency")}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <ul className="space-y-3">
                  {shownShelters.map((s) => (
                    <li key={s.id} className="flex items-start gap-3 rounded-lg border border-border p-3">
                      <Building2 className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
                      <div>
                        <p className="font-medium">{lang === "kn" ? s.nameKn : s.nameEn}</p>
                        <p className="text-sm text-muted-foreground">
                          {t(`type.${s.typeKey}`)} · {s.distanceKm} km {t("em.away")} · {t("em.capacity")}{" "}
                          {s.capacity}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
                <Button variant="outline" className="min-h-11" asChild>
                  <Link to="/emergency">{t("nav.emergency")}</Link>
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
