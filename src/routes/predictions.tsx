import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ExternalLink, MapPin, RefreshCw } from "lucide-react";

import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { karnatakaDistricts } from "@/data/karnataka-districts";
import {
  fetchDistrictRiverFlowForecast,
  type DailyRiverDischargeForecast,
  type DistrictRiverFlowForecast,
  type RiverFlowCondition,
} from "@/lib/flood-api";
import { useApp } from "@/lib/app-state";

export const Route = createFileRoute("/predictions")({
  head: () => ({
    meta: [
      { title: "River Flow Outlook — Karnataka Flood Watch" },
      {
        name: "description",
        content: "Experimental seven-day GloFAS river-flow categories for a selected Karnataka district.",
      },
    ],
  }),
  component: PredictionsPage,
});

function PredictionsPage() {
  const { t, lang, selectedDistrict, setLocation } = useApp();
  const districtId = selectedDistrict?.id;
  const [forecast, setForecast] = useState<DistrictRiverFlowForecast | null>(null);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    if (!districtId) {
      setForecast(null);
      setFailed(false);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    setForecast(null);
    setFailed(false);
    setLoading(true);
    fetchDistrictRiverFlowForecast(districtId, controller.signal)
      .then(setForecast)
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [districtId, retryKey]);

  const summary = forecast ? summarizeFlow(forecast.forecast_days) : null;

  return (
    <AppShell>
      <div className="space-y-6">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold sm:text-3xl">{t("pred.flow.title")}</h1>
            <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
              {t("pred.flow.scope")}
            </p>
          </div>
          <div className="w-full space-y-1.5 sm:w-56">
            <Label htmlFor="pred-district">{t("common.district")}</Label>
            <Select
              value={districtId ?? ""}
              onValueChange={(nextDistrictId) => setLocation({ districtId: nextDistrictId })}
            >
              <SelectTrigger id="pred-district" className="min-h-11">
                <SelectValue placeholder={t("pred.chooseDistrict")} />
              </SelectTrigger>
              <SelectContent>
                {karnatakaDistricts.map((district) => (
                  <SelectItem key={district.id} value={district.id}>
                    {lang === "kn" ? district.nameKn ?? district.name : district.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </header>

        {!districtId ? (
          <Card>
            <CardContent className="flex items-start gap-3 pt-6">
              <MapPin className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
              <div>
                <h2 className="font-semibold">{t("pred.chooseDistrict")}</h2>
                <p className="mt-1 text-sm text-muted-foreground">{t("pred.chooseDistrictHelp")}</p>
              </div>
            </CardContent>
          </Card>
        ) : loading ? (
          <Card>
            <CardContent className="pt-6 text-sm text-muted-foreground" aria-live="polite">
              {t("pred.flow.loading")}
            </CardContent>
          </Card>
        ) : failed ? (
          <Card>
            <CardContent className="flex flex-wrap items-center justify-between gap-4 pt-6">
              <p className="text-sm text-destructive" role="alert">{t("pred.flow.failed")}</p>
              <Button type="button" variant="outline" onClick={() => setRetryKey((key) => key + 1)}>
                <RefreshCw className="mr-2 size-4" aria-hidden="true" />
                {t("pred.flow.retry")}
              </Button>
            </CardContent>
          </Card>
        ) : forecast ? (
          <div className="space-y-4">
            <Card>
              <CardContent className="space-y-3 pt-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-lg font-semibold">{t("pred.flow.summaryTitle")}</h2>
                  {summary && (
                    <span className={`rounded-full border px-3 py-1 text-sm font-semibold ${conditionStyle(summary.condition)}`}>
                      {conditionLabel(t, summary.condition)}
                    </span>
                  )}
                </div>
                <p className="font-medium" role="status">
                  {summary ? summaryMessage(t, summary) : t("pred.flow.noClassification")}
                </p>
                <p className="text-sm text-muted-foreground">{t("pred.flow.thresholdMethod")}</p>
                <p className="text-sm text-muted-foreground">{t("pred.flow.limitations")}</p>
                <p className="text-sm text-muted-foreground">
                  {t("pred.flow.riverNameUnavailable")}
                </p>
                <a
                  href={forecast.source_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-sm font-medium text-primary underline underline-offset-4"
                >
                  {t("pred.flow.source")}
                  <ExternalLink className="size-4" aria-hidden="true" />
                </a>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="space-y-3 pt-6">
                <h2 className="text-lg font-semibold">{t("pred.flow.daysTitle")}</h2>
                <div className="divide-y">
                  {forecast.forecast_days.map((day) => (
                    <ForecastDay key={day.date} day={day} lang={lang} t={t} />
                  ))}
                </div>
              </CardContent>
            </Card>
            <p className="text-xs text-muted-foreground">{t("pred.flow.attribution")}</p>
          </div>
        ) : null}
      </div>
    </AppShell>
  );
}

function ForecastDay({
  day,
  lang,
  t,
}: {
  day: DailyRiverDischargeForecast;
  lang: "en" | "kn";
  t: (key: string, vars?: Record<string, string | number>) => string;
}) {
  const label = new Date(`${day.date}T00:00:00Z`).toLocaleDateString(
    lang === "kn" ? "kn-IN" : "en-IN",
    { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" },
  );
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 py-3">
      <span className="min-w-24 text-sm font-medium">{label}</span>
      <span className={`rounded-full border px-3 py-1 text-sm font-semibold ${conditionStyle(day.flow_condition)}`}>
        {conditionLabel(t, day.flow_condition)}
      </span>
      <span className="text-sm text-muted-foreground">
        {day.expected_m3_s === null ? t("pred.flow.valueUnavailable") : t("pred.flow.value", { value: day.expected_m3_s.toLocaleString(lang === "kn" ? "kn-IN" : "en-IN", { maximumFractionDigits: 1 }) })}
      </span>
    </div>
  );
}

function summarizeFlow(days: DailyRiverDischargeForecast[]) {
  const severity: Record<Exclude<RiverFlowCondition, "unavailable">, number> = {
    normal: 0,
    medium: 1,
    high: 2,
  };
  const classified = days.filter(
    (day): day is DailyRiverDischargeForecast & { flow_condition: Exclude<RiverFlowCondition, "unavailable"> } =>
      day.flow_condition !== "unavailable",
  );
  const [first, ...remaining] = classified;
  if (!first) return null;
  return remaining.reduce<{ condition: Exclude<RiverFlowCondition, "unavailable">; date: string }>(
    (highest, day) =>
      severity[day.flow_condition] > severity[highest.condition]
        ? { condition: day.flow_condition, date: day.date }
        : highest,
    { condition: first.flow_condition, date: first.date },
  );
}

function summaryMessage(
  t: (key: string, vars?: Record<string, string | number>) => string,
  summary: { condition: Exclude<RiverFlowCondition, "unavailable">; date: string },
) {
  if (summary.condition === "high") return t("pred.flow.summaryHigh", { date: summary.date });
  if (summary.condition === "medium") return t("pred.flow.summaryMedium", { date: summary.date });
  return t("pred.flow.summaryNormal");
}

function conditionLabel(
  t: (key: string, vars?: Record<string, string | number>) => string,
  condition: RiverFlowCondition,
) {
  return t(`pred.flow.condition.${condition}`);
}

function conditionStyle(condition: RiverFlowCondition): string {
  if (condition === "high") return "border-red-500/50 bg-red-500/10 text-red-700 dark:text-red-300";
  if (condition === "medium") return "border-amber-500/50 bg-amber-500/10 text-amber-800 dark:text-amber-200";
  if (condition === "normal") return "border-emerald-500/50 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300";
  return "border-border bg-muted text-muted-foreground";
}
