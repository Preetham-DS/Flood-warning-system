import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { BellRing, Clock, MapPin, ShieldAlert } from "lucide-react";

import { AppShell } from "@/components/app-shell";
import { DemoTag, RiskBadge, riskStyles } from "@/components/risk";
import { SpeakButton } from "@/components/speak-button";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { alerts, type AlertSeverity, type FloodAlert } from "@/data/flood-service";
import { getDistrict } from "@/data/karnataka";
import { useApp } from "@/lib/app-state";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/alerts")({
  head: () => ({
    meta: [
      { title: "Flood Warning Centre — Karnataka Flood Watch" },
      {
        name: "description",
        content:
          "Active flood advisories, warnings and critical alerts for Karnataka districts, with recommended actions and alert history.",
      },
      { property: "og:title", content: "Flood Warning Centre — Karnataka" },
      {
        property: "og:description",
        content: "Advisory, warning and critical flood alerts with clear recommended actions.",
      },
    ],
  }),
  component: AlertsPage,
});

const severityRisk: Record<AlertSeverity, "MODERATE" | "HIGH" | "CRITICAL"> = {
  ADVISORY: "MODERATE",
  WARNING: "HIGH",
  CRITICAL: "CRITICAL",
};

function AlertCard({ alert }: { alert: FloodAlert }) {
  const { t, lang } = useApp();
  const level = severityRisk[alert.severity];
  const style = riskStyles[level];
  const body = t(`sev.body.${alert.severity}`);
  const area = lang === "kn" ? alert.areaKn : alert.areaEn;

  return (
    <article className={cn("rounded-xl border p-4 sm:p-5", style.chip)}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-2 text-lg font-bold uppercase tracking-wide">
          <span aria-hidden="true">{style.emoji}</span>
          {t(`sev.${alert.severity}`)}
        </p>
        <span className="rounded-full border border-current/30 bg-card/60 px-2.5 py-0.5 text-xs font-semibold">
          {t(`alerts.status.${alert.status}`)}
        </span>
      </div>

      <p className="mt-3 flex items-center gap-1.5 text-base font-semibold">
        <MapPin className="size-4" aria-hidden="true" />
        {area}
      </p>
      <p className={cn("mt-3 leading-relaxed", lang === "kn" ? "text-lg" : "text-base")} lang={lang}>
        {body}
      </p>

      <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
        <div className="rounded-lg border border-border bg-card p-3">
          <dt className="text-muted-foreground">{t("alerts.issued")}</dt>
          <dd className="mt-0.5 font-medium">{alert.issuedAt}</dd>
        </div>
        <div className="rounded-lg border border-border bg-card p-3">
          <dt className="text-muted-foreground">{t("alerts.timeframe")}</dt>
          <dd className="mt-0.5 font-medium">{lang === "kn" ? alert.timeframeKn : alert.timeframeEn}</dd>
        </div>
        <div className="rounded-lg border border-border bg-card p-3">
          <dt className="text-muted-foreground">{t("alerts.reason")}</dt>
          <dd className="mt-0.5 font-medium">{t(alert.reasonKey)}</dd>
        </div>
        <div className="rounded-lg border border-border bg-card p-3">
          <dt className="text-muted-foreground">{t("common.probability")}</dt>
          <dd className="mt-0.5 font-medium tabular-nums">{alert.probability}%</dd>
        </div>
      </dl>

      <div className="mt-4 rounded-lg border border-border bg-card p-3">
        <p className="text-sm font-semibold">{t("alerts.action")}</p>
        <p className="mt-1 leading-relaxed" lang={lang}>
          {t(`advice.${alert.risk}`)}
        </p>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <SpeakButton text={`${t(`sev.${alert.severity}`)}. ${body} ${t(`advice.${alert.risk}`)}`} />
        <Button variant="secondary" className="min-h-11" asChild>
          <Link to="/predictions" search={{ district: alert.districtId }}>
            {t("common.viewPrediction")}
          </Link>
        </Button>
        <Button variant="outline" className="min-h-11" asChild>
          <Link to="/risk-map">{t("common.viewLocation")}</Link>
        </Button>
      </div>
    </article>
  );
}

function AlertsPage() {
  const { t, lang } = useApp();
  const [filter, setFilter] = useState<"ALL" | AlertSeverity>("ALL");

  const active = alerts.filter((a) => a.status === "active" && (filter === "ALL" || a.severity === filter));
  const history = alerts.filter((a) => filter === "ALL" || a.severity === filter);

  return (
    <AppShell>
      <div className="space-y-6">
        <header className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="flex items-center gap-2 text-2xl font-semibold sm:text-3xl">
              <ShieldAlert className="size-6 text-primary" aria-hidden="true" />
              {t("alerts.title")}
            </h1>
            <p className="mt-1 text-muted-foreground">{t("common.demoData")}</p>
          </div>
          <DemoTag />
        </header>

        <div className="flex flex-wrap gap-2" role="group" aria-label={t("alerts.filter")}>
          {(["ALL", "ADVISORY", "WARNING", "CRITICAL"] as const).map((f) => (
            <Button
              key={f}
              variant={filter === f ? "default" : "outline"}
              className="min-h-11"
              aria-pressed={filter === f}
              onClick={() => setFilter(f)}
            >
              {f === "ALL" ? t("alerts.all") : t(`sev.${f}`)}
            </Button>
          ))}
        </div>

        <section aria-labelledby="active-alerts" className="space-y-4">
          <h2 id="active-alerts" className="flex items-center gap-2 text-xl font-semibold">
            <BellRing className="size-5 text-primary" aria-hidden="true" />
            {t("alerts.active")} ({active.length})
          </h2>
          {active.length === 0 ? (
            <Card>
              <CardContent className="py-8 text-center text-muted-foreground">{t("alerts.none")}</CardContent>
            </Card>
          ) : (
            active.map((a) => <AlertCard key={a.id} alert={a} />)
          )}
        </section>

        <section aria-labelledby="alert-history">
          <Card>
            <CardHeader>
              <CardTitle id="alert-history" className="flex items-center gap-2 text-lg">
                <Clock className="size-5 text-primary" aria-hidden="true" />
                {t("alerts.history")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="divide-y divide-border">
                {history.map((a) => {
                  const d = getDistrict(a.districtId);
                  return (
                    <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                      <div className="min-w-0">
                        <p className="flex items-center gap-2 font-medium">
                          <span aria-hidden="true">{riskStyles[severityRisk[a.severity]].emoji}</span>
                          {t(`sev.${a.severity}`)}
                          <span className="text-muted-foreground">·</span>
                          <span className="truncate">
                            {lang === "kn" ? (d?.nameKn ?? a.areaKn) : (d?.name ?? a.areaEn)}
                          </span>
                        </p>
                        <p className="mt-0.5 text-sm text-muted-foreground">{a.issuedAt}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <RiskBadge level={a.risk} short size="sm" />
                        <span
                          className={cn(
                            "rounded-full border px-2.5 py-0.5 text-xs font-semibold",
                            a.status === "active"
                              ? "border-risk-high/40 bg-risk-high-soft text-risk-high"
                              : "border-border bg-secondary text-muted-foreground",
                          )}
                        >
                          {t(`alerts.status.${a.status}`)}
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </CardContent>
          </Card>
        </section>
      </div>
    </AppShell>
  );
}
