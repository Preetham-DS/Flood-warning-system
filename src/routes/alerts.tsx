import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ExternalLink, RefreshCw, ShieldAlert } from "lucide-react";

import { AppShell } from "@/components/app-shell";
import { EmailNotificationSettings } from "@/components/email-notification-settings";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useApp } from "@/lib/app-state";
import {
  fetchDistrictRiverFlowForecast,
  type DistrictRiverFlowForecast,
  type RiverFlowCondition,
} from "@/lib/flood-api";
import { fetchOfficialAlerts, type OfficialAlertsResponse } from "@/lib/official-alerts-api";

export const Route = createFileRoute("/alerts")({
  head: () => ({
    meta: [
      { title: "Official Flood Alerts - Karnataka Flood Watch" },
      {
        name: "description",
        content: "Official public flood alerts relayed from NDMA SACHET.",
      },
    ],
  }),
  component: AlertsPage,
});

function AlertsPage() {
  const { t, lang, selectedDistrict } = useApp();
  const [result, setResult] = useState<OfficialAlertsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [retryKey, setRetryKey] = useState(0);
  const [flowForecast, setFlowForecast] = useState<DistrictRiverFlowForecast | null>(null);
  const [flowLoading, setFlowLoading] = useState(false);
  const [flowFailed, setFlowFailed] = useState(false);
  const [flowRetryKey, setFlowRetryKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setResult(null);
    setLoading(true);
    setFailed(false);
    fetchOfficialAlerts(selectedDistrict?.id, controller.signal)
      .then(setResult)
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [selectedDistrict?.id, retryKey]);

  useEffect(() => {
    if (!selectedDistrict?.id) {
      setFlowForecast(null);
      setFlowLoading(false);
      setFlowFailed(false);
      return;
    }

    const controller = new AbortController();
    setFlowForecast(null);
    setFlowLoading(true);
    setFlowFailed(false);
    fetchDistrictRiverFlowForecast(selectedDistrict.id, controller.signal)
      .then(setFlowForecast)
      .catch(() => {
        if (!controller.signal.aborted) setFlowFailed(true);
      })
      .finally(() => {
        if (!controller.signal.aborted) setFlowLoading(false);
      });
    return () => controller.abort();
  }, [selectedDistrict?.id, flowRetryKey]);

  const locale = lang === "kn" ? "kn-IN" : "en-IN";
  const formatDate = (value: string | null) => {
    if (!value) return t("alerts.feed.timeUnknown");
    const date = new Date(value);
    return Number.isNaN(date.getTime())
      ? value
      : new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" }).format(date);
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <header className="flex items-center gap-3">
          <ShieldAlert className="h-7 w-7 text-primary" aria-hidden="true" />
          <div>
            <h1 className="text-2xl font-semibold">{t("alerts.title")}</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {selectedDistrict
                ? t("alerts.feed.districtScope", { district: selectedDistrict.name })
                : t("alerts.feed.karnatakaScope")}
            </p>
          </div>
        </header>

        <Card>
          <CardContent className="space-y-3 pt-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-semibold">{t("alerts.flow.title")}</h2>
              {selectedDistrict && !flowLoading && !flowFailed && flowForecast && (
                <Button variant="ghost" size="sm" onClick={() => setFlowRetryKey((key) => key + 1)}>
                  <RefreshCw className="mr-2 size-4" aria-hidden="true" />
                  {t("alerts.flow.refresh")}
                </Button>
              )}
            </div>
            {!selectedDistrict ? (
              <p className="text-sm text-muted-foreground">{t("alerts.flow.chooseDistrict")}</p>
            ) : flowLoading ? (
              <p className="text-sm text-muted-foreground" role="status">{t("alerts.flow.loading")}</p>
            ) : flowFailed ? (
              <div className="flex flex-wrap items-center justify-between gap-3" role="alert">
                <p className="text-sm text-destructive">{t("alerts.flow.failed")}</p>
                <Button variant="outline" onClick={() => setFlowRetryKey((key) => key + 1)}>
                  <RefreshCw className="mr-2 size-4" aria-hidden="true" />
                  {t("alerts.flow.retry")}
                </Button>
              </div>
            ) : flowForecast ? (
              <FlowAdvisory forecast={flowForecast} locale={locale} t={t} />
            ) : (
              <p className="text-sm text-muted-foreground">{t("alerts.flow.unavailable")}</p>
            )}
          </CardContent>
        </Card>

        <EmailNotificationSettings />

        <Card>
          <CardContent className="space-y-4 pt-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-semibold">{t("alerts.feed.sectionTitle")}</h2>
              {!loading && !failed && result && (
                <Button variant="ghost" size="sm" onClick={() => setRetryKey((key) => key + 1)}>
                  <RefreshCw className="mr-2 size-4" aria-hidden="true" />
                  {t("alerts.feed.refresh")}
                </Button>
              )}
            </div>
            <div className="rounded-lg border border-primary/30 bg-primary/5 p-4">
              <p className="font-medium">{t("alerts.feed.sourceNote")}</p>
              <p className="mt-2 text-sm text-muted-foreground">{t("alerts.noRiskInference")}</p>
              <a
                className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-primary underline underline-offset-4"
                href="https://sachet.ndma.gov.in/"
                target="_blank"
                rel="noreferrer"
              >
                {t("alerts.feed.openSource")} <ExternalLink className="size-4" aria-hidden="true" />
              </a>
            </div>

            {loading && <p role="status">{t("alerts.feed.loading")}</p>}

            {failed && (
              <div className="space-y-3 rounded-lg border border-destructive/50 p-4" role="alert">
                <p>{t("alerts.feed.failed")}</p>
                <Button variant="outline" onClick={() => setRetryKey((key) => key + 1)}>
                  <RefreshCw className="mr-2 size-4" aria-hidden="true" />
                  {t("alerts.feed.retry")}
                </Button>
              </div>
            )}

            {!loading && !failed && result && (
              <>
                <p className="text-sm text-muted-foreground">
                  {t("alerts.feed.lastChecked", { time: formatDate(result.retrieved_at) })}
                </p>
                {result.unverified_candidates > 0 && (
                  <p className="rounded-lg border border-amber-500/50 p-3 text-sm" role="status">
                    {t("alerts.feed.partial", { count: result.unverified_candidates })}
                  </p>
                )}
                {result.alerts.length === 0 ? (
                  <div className="space-y-2 rounded-lg border p-4">
                    <p className="font-medium">{t("alerts.feed.empty")}</p>
                    <p className="text-sm text-muted-foreground">{t("alerts.feed.emptyCaution")}</p>
                  </div>
                ) : (
                  <ul className="space-y-3">
                    {result.alerts.map((alert) => (
                      <li key={alert.identifier}>
                        <article className="space-y-3 rounded-lg border border-amber-500/50 bg-amber-500/5 p-4">
                          <h2 className="font-semibold">{alert.headline}</h2>
                          <p className="text-sm text-muted-foreground">
                            {t("alerts.feed.issued", { time: formatDate(alert.issued_at) })}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {t("alerts.feed.validUntil", { time: formatDate(alert.expires_at) })}
                          </p>
                          <a
                            className="inline-flex items-center gap-1 text-sm font-medium text-primary underline underline-offset-4"
                            href={alert.source_url}
                            target="_blank"
                            rel="noreferrer"
                          >
                            {t("alerts.feed.viewOfficialAlert")}
                            <ExternalLink className="size-4" aria-hidden="true" />
                          </a>
                        </article>
                      </li>
                    ))}
                  </ul>
                )}
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}

function FlowAdvisory({
  forecast,
  locale,
  t,
}: {
  forecast: DistrictRiverFlowForecast;
  locale: string;
  t: (key: string, vars?: Record<string, string | number>) => string;
}) {
  const severity: Record<Exclude<RiverFlowCondition, "unavailable">, number> = {
    normal: 0,
    medium: 1,
    high: 2,
  };
  const classified = forecast.forecast_days.filter(
    (day): day is (typeof forecast.forecast_days)[number] & {
      flow_condition: Exclude<RiverFlowCondition, "unavailable">;
    } => day.flow_condition !== "unavailable",
  );
  const highest = classified.reduce<(typeof classified)[number] | null>(
    (current, day) =>
      !current || severity[day.flow_condition] > severity[current.flow_condition] ? day : current,
    null,
  );

  if (!highest) {
    return <p className="text-sm text-muted-foreground">{t("alerts.flow.unavailable")}</p>;
  }

  const condition = highest.flow_condition;
  const date = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "UTC" }).format(
    new Date(`${highest.date}T00:00:00Z`),
  );
  const messageKey = condition === "high"
    ? "alerts.flow.high"
    : condition === "medium"
      ? "alerts.flow.medium"
      : "alerts.flow.normal";

  return (
    <div className={`space-y-2 rounded-lg border p-4 ${flowConditionStyle(condition)}`}>
      <p className="font-semibold">{t(`pred.flow.condition.${condition}`)}</p>
      <p className="text-sm">{t(messageKey, { date })}</p>
      <p className="text-xs">{t("alerts.flow.experimentalNote")}</p>
    </div>
  );
}

function flowConditionStyle(condition: Exclude<RiverFlowCondition, "unavailable">): string {
  if (condition === "high") return "border-red-500/50 bg-red-500/10 text-red-800 dark:text-red-200";
  if (condition === "medium") return "border-amber-500/50 bg-amber-500/10 text-amber-900 dark:text-amber-200";
  return "border-emerald-500/50 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200";
}
