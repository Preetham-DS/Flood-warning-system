import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowRight,
  BellRing,
  CloudRain,
  Droplets,
  Gauge,
  LifeBuoy,
  MapPin,
  Sprout,
  Thermometer,
  Waves,
} from "lucide-react";
import { toast } from "sonner";

import { AppShell } from "@/components/app-shell";
import { KarnatakaMap, RiskLegend } from "@/components/karnataka-map";
import { DemoTag, ProbabilityBar, RiskBadge, TrendPill, riskStyles } from "@/components/risk";
import { SpeakButton } from "@/components/speak-button";
import { LocationDialog } from "@/components/location-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useApp } from "@/lib/app-state";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Am I Safe? — Karnataka Flood Watch" },
      {
        name: "description",
        content:
          "AI-driven flood early warning for Karnataka: current flood risk, district risk map, predictions, alerts and community reports.",
      },
      { property: "og:title", content: "Am I Safe? — Karnataka Flood Watch" },
      {
        property: "og:description",
        content: "Check your current flood risk in Karnataka and know exactly what to do next.",
      },
    ],
  }),
  component: HomePage,
});

function HomePage() {
  const { t, district, locationLabel, lang, setLocation, pushSimulatedWarning, alertsEnabled, setAlertsEnabled } =
    useApp();
  const navigate = useNavigate();
  const c = district.conditions;
  const trendCopy =
    district.trend === "increasing"
      ? t("home.risingNext3")
      : district.trend === "decreasing"
        ? t("home.fallingNext3")
        : t("home.stableNext3");
  const advice = t(`advice.${district.risk}`);
  const style = riskStyles[district.risk];

  const conditions = [
    { icon: CloudRain, labelKey: "cond.rainfall", value: `${c.rainfallMm} mm` },
    { icon: Waves, labelKey: "cond.waterLevel", value: `${c.waterLevelM} m` },
    { icon: Droplets, labelKey: "cond.forecast", value: `${c.forecastRainfallMm} mm` },
    { icon: Sprout, labelKey: "cond.soil", value: `${c.soilMoisturePct}%` },
    { icon: Thermometer, labelKey: "cond.temp", value: `${c.temperatureC}°C` },
    { icon: Gauge, labelKey: "cond.humidity", value: `${c.humidityPct}%` },
  ];

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <MapPin className="size-4 text-primary" aria-hidden="true" />
              {t("home.yourLocation")}
            </p>
            <h1 className="mt-1 text-2xl font-semibold sm:text-3xl">📍 {locationLabel}</h1>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <DemoTag />
            <LocationDialog
              trigger={
                <Button variant="outline" className="min-h-11">
                  {t("common.change")}
                </Button>
              }
            />
          </div>
        </div>

        {/* Big risk card */}
        <section
          aria-labelledby="current-risk-heading"
          className={cn("rounded-2xl border p-5 sm:p-7", style.chip)}
        >
          <h2
            id="current-risk-heading"
            className="text-sm font-semibold uppercase tracking-widest opacity-90"
          >
            {t("home.currentRisk")}
          </h2>
          <div className="mt-3 flex flex-wrap items-end gap-x-6 gap-y-3">
            <p className="flex items-baseline gap-3 font-display text-5xl font-bold leading-none sm:text-6xl">
              <span aria-hidden="true">{style.emoji}</span>
              <span>{t(`risk.short.${district.risk}`)}</span>
            </p>
            <p className="text-2xl font-semibold tabular-nums">
              {district.probability}%{" "}
              <span className="text-base font-normal opacity-80">{t("common.probability")}</span>
            </p>
          </div>
          <p className="mt-4 text-base font-medium">{trendCopy}</p>
          <div className="mt-4 max-w-xl">
            <ProbabilityBar value={district.probability} level={district.risk} />
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <TrendPill trend={district.trend} />
            <span className="text-sm opacity-80">
              {t("common.updated")} {district.updatedMinutesAgo} {t("common.minutesAgo")}
            </span>
          </div>
        </section>

        {/* What to do */}
        <Card>
          <CardHeader>
            <CardTitle className="text-xl">{t("home.whatToDo")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p
              className={cn("text-lg leading-relaxed", lang === "kn" && "text-xl")}
              lang={lang}
            >
              {advice}
            </p>
            <div className="flex flex-wrap gap-2">
              <SpeakButton text={`${t(`risk.${district.risk}`)}. ${advice}`} />
              <Button variant="secondary" className="min-h-11" asChild>
                <Link to="/emergency">
                  <LifeBuoy className="size-4" aria-hidden="true" />
                  {t("nav.emergency")}
                </Link>
              </Button>
              <Button
                variant="outline"
                className="min-h-11"
                onClick={() => {
                  if (!alertsEnabled) setAlertsEnabled(true);
                  pushSimulatedWarning();
                  toast.success(t("notif.simulated"));
                }}
              >
                <BellRing className="size-4" aria-hidden="true" />
                {t("notif.simulate")}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Key conditions */}
        <section aria-labelledby="conditions-heading">
          <h2 id="conditions-heading" className="mb-3 text-xl font-semibold">
            {t("home.keyConditions")}
          </h2>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {conditions.map(({ icon: Icon, labelKey, value }) => (
              <li key={labelKey} className="panel-surface p-4">
                <p className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Icon className="size-4 text-primary" aria-hidden="true" />
                  {t(labelKey)}
                </p>
                <p className="mt-2 text-2xl font-semibold tabular-nums">{value}</p>
              </li>
            ))}
          </ul>
        </section>

        {/* Map */}
        <Card>
          <CardHeader className="gap-1">
            <CardTitle className="text-xl">{t("home.mapTitle")}</CardTitle>
            <p className="text-sm text-muted-foreground">{t("home.mapHelp")}</p>
          </CardHeader>
          <CardContent className="space-y-4">
            <KarnatakaMap
              selectedId={district.id}
              onSelect={(d) => {
                setLocation({ districtId: d.id });
                toast.info(`${lang === "kn" ? d.nameKn : d.name} — ${t(`risk.${d.risk}`)}`);
              }}
              className="aspect-[5/6] sm:aspect-[4/3]"
            />
            <RiskLegend />
            <div className="flex flex-wrap gap-2">
              <Button className="min-h-11" asChild>
                <Link to="/risk-map">
                  {t("home.openMap")}
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              </Button>
              <Button variant="outline" className="min-h-11" onClick={() => navigate({ to: "/predictions" })}>
                {t("common.viewPrediction")}
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card className="border-primary/25 bg-panel">
          <CardHeader>
            <CardTitle className="text-lg">{t("home.explainerTitle")}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="max-w-3xl leading-relaxed text-muted-foreground">{t("home.explainerBody")}</p>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
