import { createFileRoute } from "@tanstack/react-router";
import {
  Activity,
  BrainCircuit,
  CloudRain,
  Database,
  Gauge,
  History,
  Info,
  Map as MapIcon,
  Megaphone,
  ShieldAlert,
  Siren,
  Users,
} from "lucide-react";

import { AppShell } from "@/components/app-shell";
import { DemoTag } from "@/components/risk";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useApp } from "@/lib/app-state";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About the Karnataka Flood Warning Prototype" },
      {
        name: "description",
        content:
          "How this AI-driven flood early-warning prototype works: data collection, processing, prediction, risk assessment, warnings and community response.",
      },
      { property: "og:title", content: "About the Karnataka Flood Warning Prototype" },
      {
        property: "og:description",
        content: "Workflow, data sources and system status of the flood early-warning prototype.",
      },
    ],
  }),
  component: AboutPage,
});

const workflow = [
  { key: "wf.collection", Icon: Database },
  { key: "wf.processing", Icon: Activity },
  { key: "wf.prediction", Icon: BrainCircuit },
  { key: "wf.assessment", Icon: Gauge },
  { key: "wf.warning", Icon: Siren },
  { key: "wf.response", Icon: Users },
] as const;

const sources = [
  { key: "src.rainfall", Icon: CloudRain },
  { key: "src.weather", Icon: CloudRain },
  { key: "src.water", Icon: Activity },
  { key: "src.historical", Icon: History },
  { key: "src.terrain", Icon: MapIcon },
  { key: "src.community", Icon: Megaphone },
] as const;

const status = [
  { key: "status.weather", state: "state.connected" },
  { key: "status.rainfall", state: "state.connected" },
  { key: "status.waterLevel", state: "state.connected" },
  { key: "status.aiEngine", state: "state.running" },
  { key: "status.community", state: "state.available" },
] as const;

function AboutPage() {
  const { t, lang } = useApp();

  return (
    <AppShell>
      <div className="space-y-6">
        <header className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="flex items-center gap-2 text-2xl font-semibold sm:text-3xl">
              <Info className="size-6 text-primary" aria-hidden="true" />
              {t("about.title")}
            </h1>
            <p className="mt-2 max-w-3xl leading-relaxed text-muted-foreground" lang={lang}>
              {t("about.intro")}
            </p>
          </div>
          <DemoTag />
        </header>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">{t("about.workflow")}</CardTitle>
          </CardHeader>
          <CardContent>
            <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {workflow.map((step, i) => (
                <li
                  key={step.key}
                  className="flex items-start gap-3 rounded-xl border border-border bg-panel p-4"
                >
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <step.Icon className="size-5" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      {String(i + 1).padStart(2, "0")}
                    </p>
                    <p className="font-medium">{t(step.key)}</p>
                  </div>
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>

        <div className="grid gap-5 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">{t("about.sources")}</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2.5">
                {sources.map((s) => (
                  <li key={s.key} className="flex items-center gap-3 rounded-lg border border-border p-3">
                    <s.Icon className="size-5 text-primary" aria-hidden="true" />
                    <span>{t(s.key)}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">{t("about.status")}</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2.5">
                {status.map((s) => (
                  <li
                    key={s.key}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border p-3"
                  >
                    <span>{t(s.key)}</span>
                    <span className="flex items-center gap-2 rounded-full border border-risk-low/40 bg-risk-low-soft px-2.5 py-0.5 text-xs font-semibold text-risk-low">
                      <span className="size-2 rounded-full bg-risk-low" aria-hidden="true" />
                      {t(s.state)}
                    </span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </div>

        <div className="flex items-start gap-3 rounded-xl border border-risk-moderate/35 bg-risk-moderate-soft p-4 text-risk-moderate">
          <ShieldAlert className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
          <p className="font-medium" lang={lang}>
            {t("about.disclaimer")}
          </p>
        </div>
      </div>
    </AppShell>
  );
}
