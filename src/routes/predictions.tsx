import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Brain, Clock } from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { z } from "zod";

import { AppShell } from "@/components/app-shell";
import { DemoTag, ProbabilityBar, RiskBadge, TrendPill, riskCssVar } from "@/components/risk";
import { SpeakButton } from "@/components/speak-button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { districts, getDistrict } from "@/data/karnataka";
import { buildPrediction } from "@/data/flood-service";
import { useApp } from "@/lib/app-state";

const searchSchema = z.object({ district: z.string().optional() });

export const Route = createFileRoute("/predictions")({
  validateSearch: searchSchema,
  head: () => ({
    meta: [
      { title: "AI Flood Prediction — Karnataka Flood Watch" },
      {
        name: "description",
        content:
          "24-hour AI flood probability prediction for Karnataka districts, with the factors driving each forecast explained in plain language.",
      },
      { property: "og:title", content: "AI Flood Prediction for Karnataka" },
      {
        property: "og:description",
        content: "See how flood probability is expected to change over the next 24 hours.",
      },
    ],
  }),
  component: PredictionsPage,
});

function PredictionsPage() {
  const { t, lang, districtId } = useApp();
  const search = Route.useSearch();
  const [activeId, setActiveId] = useState(search.district ?? districtId);
  const district = getDistrict(activeId) ?? districts[0]!;
  const prediction = useMemo(() => buildPrediction(district), [district]);
  const peak = prediction.series.reduce((a, b) => (b.probability > a.probability ? b : a));
  const explanation = district.probability >= 55 ? t("pred.explainHigh") : t("pred.explainLow");

  return (
    <AppShell>
      <div className="space-y-6">
        <header className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="flex items-center gap-2 text-2xl font-semibold sm:text-3xl">
              <Brain className="size-6 text-primary" aria-hidden="true" />
              {t("pred.title")}
            </h1>
            <p className="mt-1 text-muted-foreground">{t("common.demoData")}</p>
          </div>
          <div className="flex items-end gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="pred-district" className="text-xs uppercase tracking-wide text-muted-foreground">
                {t("common.district")}
              </Label>
              <Select value={activeId} onValueChange={setActiveId}>
                <SelectTrigger id="pred-district" className="min-h-11 w-[13rem]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {districts.map((d) => (
                    <SelectItem key={d.id} value={d.id}>
                      {lang === "kn" ? d.nameKn : d.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <DemoTag className="mb-3" />
          </div>
        </header>

        <div className="grid gap-4 sm:grid-cols-3">
          <Card>
            <CardContent className="pt-6">
              <p className="text-sm text-muted-foreground">{t("common.probability")}</p>
              <p className="mt-1 font-display text-4xl font-bold tabular-nums">{prediction.probability}%</p>
              <div className="mt-3">
                <ProbabilityBar value={prediction.probability} level={prediction.risk} />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="space-y-3 pt-6">
              <p className="text-sm text-muted-foreground">{t("common.riskLevel")}</p>
              <RiskBadge level={prediction.risk} size="lg" />
              <TrendPill trend={district.trend} />
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <Clock className="size-4" aria-hidden="true" />
                {t("pred.window")}
              </p>
              <p className="mt-1 text-2xl font-semibold">{t("pred.next24")}</p>
              <p className="mt-2 text-sm text-muted-foreground">
                {t("pred.confidence")}: <span className="font-semibold">{prediction.confidence}%</span>
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                {t("map.expectedWindow")}: {lang === "kn" ? district.riskWindowKn : district.riskWindow}
              </p>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">{t("pred.chartTitle")}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={prediction.series} margin={{ left: -18, right: 8, top: 8 }}>
                  <defs>
                    <linearGradient id="riskFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={riskCssVar[prediction.risk]} stopOpacity={0.45} />
                      <stop offset="100%" stopColor={riskCssVar[prediction.risk]} stopOpacity={0.04} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                  <XAxis dataKey="label" stroke="var(--color-muted-foreground)" fontSize={12} />
                  <YAxis domain={[0, 100]} unit="%" stroke="var(--color-muted-foreground)" fontSize={12} />
                  <Tooltip
                    contentStyle={{
                      background: "var(--color-card)",
                      border: "1px solid var(--color-border)",
                      borderRadius: 10,
                      color: "var(--color-foreground)",
                    }}
                    formatter={(v) => [`${v}%`, t("common.probability")]}
                  />
                  <Area
                    type="monotone"
                    dataKey="probability"
                    stroke={riskCssVar[prediction.risk]}
                    strokeWidth={3}
                    fill="url(#riskFill)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            <p className="mt-3 text-sm text-muted-foreground">
              {t("common.probability")}: {peak.probability}% ({peak.label})
            </p>
          </CardContent>
        </Card>

        <div className="grid gap-5 lg:grid-cols-2">
          <Card>
            <CardHeader className="gap-1">
              <CardTitle className="text-lg">{t("pred.factors")}</CardTitle>
              <p className="text-sm text-muted-foreground">{t("pred.factorsHelp")}</p>
            </CardHeader>
            <CardContent>
              <ul className="space-y-4">
                {[...prediction.factors]
                  .sort((a, b) => b.influence - a.influence)
                  .map((f) => (
                    <li key={f.key}>
                      <ProbabilityBar
                        value={f.influence}
                        level={prediction.risk}
                        label={`${t(`factor.${f.key}`)} — ${t("pred.influence")}`}
                      />
                    </li>
                  ))}
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">{t("pred.explanation")}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className={lang === "kn" ? "text-xl leading-relaxed" : "text-lg leading-relaxed"} lang={lang}>
                {explanation}
              </p>
              <p className="text-base leading-relaxed text-muted-foreground" lang={lang}>
                {t(`advice.${prediction.risk}`)}
              </p>
              <SpeakButton text={`${explanation} ${t(`advice.${prediction.risk}`)}`} />
            </CardContent>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
