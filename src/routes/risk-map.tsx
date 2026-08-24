import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, MapPin } from "lucide-react";
import { toast } from "sonner";

import { AppShell } from "@/components/app-shell";
import { KarnatakaMap, RiskLegend } from "@/components/karnataka-map";
import { DemoTag, ProbabilityBar, RiskBadge, TrendPill } from "@/components/risk";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { districts, type District } from "@/data/karnataka";
import { useApp } from "@/lib/app-state";

export const Route = createFileRoute("/risk-map")({
  head: () => ({
    meta: [
      { title: "Karnataka Flood Risk Map — Flood Watch" },
      {
        name: "description",
        content:
          "District-level flood risk map for Karnataka with rivers, risk markers and detailed area information.",
      },
      { property: "og:title", content: "Karnataka Flood Risk Map" },
      {
        property: "og:description",
        content: "Explore flood risk district by district across Karnataka.",
      },
    ],
  }),
  component: RiskMapPage,
});

function RiskMapPage() {
  const { t, lang, district, setLocation } = useApp();
  const [selected, setSelected] = useState<District>(district);
  const [showRivers, setShowRivers] = useState(true);

  return (
    <AppShell>
      <div className="space-y-6">
        <header className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold sm:text-3xl">{t("map.title")}</h1>
            <p className="mt-1 max-w-2xl text-muted-foreground">{t("map.subtitle")}</p>
          </div>
          <DemoTag />
        </header>

        <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
          <Card>
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
              <CardTitle className="text-lg">
                {t("map.districts")}: {districts.length}
              </CardTitle>
              <div className="flex items-center gap-2">
                <Label htmlFor="river-layer" className="text-sm">
                  {t("map.riverLayer")}
                </Label>
                <Switch id="river-layer" checked={showRivers} onCheckedChange={setShowRivers} />
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <KarnatakaMap
                selectedId={selected.id}
                onSelect={setSelected}
                showRivers={showRivers}
                className="aspect-[5/6] sm:aspect-[4/3] lg:aspect-[4/5]"
              />
              <div>
                <p className="mb-2 text-sm font-semibold">{t("map.legend")}</p>
                <RiskLegend />
              </div>
              <p className="text-xs text-muted-foreground">{t("common.demoData")}</p>
            </CardContent>
          </Card>

          <div className="space-y-4">
            <Card>
              <CardHeader className="gap-1">
                <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                  <MapPin className="size-4 text-primary" aria-hidden="true" />
                  {t("common.district")}
                </p>
                <CardTitle className="text-2xl">
                  {lang === "kn" ? selected.nameKn : selected.name}
                </CardTitle>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <RiskBadge level={selected.risk} />
                  <TrendPill trend={selected.trend} />
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <ProbabilityBar
                  value={selected.probability}
                  level={selected.risk}
                  label={t("common.probability")}
                />
                <dl className="grid grid-cols-2 gap-3 text-sm">
                  {[
                    { k: "cond.rainfall", v: `${selected.conditions.rainfallMm} mm` },
                    { k: "cond.waterLevel", v: `${selected.conditions.waterLevelM} m` },
                    { k: "cond.forecast", v: `${selected.conditions.forecastRainfallMm} mm` },
                    { k: "cond.soil", v: `${selected.conditions.soilMoisturePct}%` },
                    { k: "map.expectedWindow", v: lang === "kn" ? selected.riskWindowKn : selected.riskWindow },
                    { k: "common.trend", v: t(`trend.${selected.trend}`) },
                  ].map((row) => (
                    <div key={row.k} className="rounded-lg border border-border bg-panel p-3">
                      <dt className="text-muted-foreground">{t(row.k)}</dt>
                      <dd className="mt-1 font-semibold">{row.v}</dd>
                    </div>
                  ))}
                </dl>
                <div className="flex flex-col gap-2">
                  <Button className="min-h-11" asChild>
                    <Link to="/predictions" search={{ district: selected.id }}>
                      {t("common.viewPrediction")}
                      <ArrowRight className="size-4" aria-hidden="true" />
                    </Link>
                  </Button>
                  <Button
                    variant="outline"
                    className="min-h-11"
                    onClick={() => {
                      setLocation({ districtId: selected.id });
                      toast.success(t("map.setAsMyArea"));
                    }}
                  >
                    {t("map.setAsMyArea")}
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">
                  {t("common.updated")} {selected.updatedMinutesAgo} {t("common.minutesAgo")}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">{t("ins.districtCompare")}</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-3">
                  {[...districts]
                    .sort((a, b) => b.probability - a.probability)
                    .slice(0, 6)
                    .map((d) => (
                      <li key={d.id}>
                        <button
                          type="button"
                          onClick={() => setSelected(d)}
                          className="w-full rounded-lg px-1 py-1 text-left hover:bg-accent"
                        >
                          <div className="flex items-center justify-between gap-2 text-sm">
                            <span className="truncate font-medium">
                              {lang === "kn" ? d.nameKn : d.name}
                            </span>
                            <span className="shrink-0 tabular-nums">{d.probability}%</span>
                          </div>
                          <div className="mt-1.5">
                            <ProbabilityBar value={d.probability} level={d.risk} />
                          </div>
                        </button>
                      </li>
                    ))}
                </ul>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
