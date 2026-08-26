import { createFileRoute } from "@tanstack/react-router";
import { BarChart3, TrendingUp } from "lucide-react";
import {
  Area,
  ComposedChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { AppShell } from "@/components/app-shell";
import { DemoTag, ProbabilityBar, RiskBadge } from "@/components/risk";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  historicalAbovePct,
  rainfallTrend,
  seasonalPattern,
  waterLevelTrend,
} from "@/data/flood-service";
import { districts } from "@/data/karnataka";
import { useApp } from "@/lib/app-state";

export const Route = createFileRoute("/insights")({
  head: () => ({
    meta: [
      { title: "Rainfall & Flood Insights — Karnataka Flood Watch" },
      {
        name: "description",
        content:
          "Rainfall trends, historical comparison, district risk ranking, water-level trends and seasonal flood patterns for Karnataka.",
      },
      { property: "og:title", content: "Rainfall & Flood Insights — Karnataka" },
      {
        property: "og:description",
        content: "Charts comparing current rainfall and water levels with historical patterns.",
      },
    ],
  }),
  component: InsightsPage,
});

const tooltipStyle = {
  background: "var(--color-card)",
  border: "1px solid var(--color-border)",
  borderRadius: 10,
  color: "var(--color-foreground)",
};

function InsightsPage() {
  const { t, lang } = useApp();
  const ranked = [...districts].sort((a, b) => b.probability - a.probability);

  return (
    <AppShell>
      <div className="space-y-6">
        <header className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="flex items-center gap-2 text-2xl font-semibold sm:text-3xl">
              <BarChart3 className="size-6 text-primary" aria-hidden="true" />
              {t("ins.title")}
            </h1>
            <p className="mt-1 text-muted-foreground">{t("common.demoData")}</p>
          </div>
          <DemoTag />
        </header>

        <Card className="border-risk-high/30 bg-risk-high-soft">
          <CardContent className="flex items-start gap-3 pt-6 text-risk-high">
            <TrendingUp className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
            <div>
              <p className="font-semibold">{t("ins.historical")}</p>
              <p className="mt-1 text-lg" lang={lang}>
                {t("ins.historicalBody", { n: historicalAbovePct })}
              </p>
            </div>
          </CardContent>
        </Card>

        <div className="grid gap-5 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">{t("ins.rainfallTrend")}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={rainfallTrend} margin={{ left: -18, right: 8, top: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                    <XAxis dataKey="day" stroke="var(--color-muted-foreground)" fontSize={12} />
                    <YAxis stroke="var(--color-muted-foreground)" fontSize={12} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Legend />
                    <Bar
                      dataKey="rainfall"
                      name={t("ins.rainfallMm")}
                      fill="var(--risk-high)"
                      radius={[4, 4, 0, 0]}
                    />
                    <Bar
                      dataKey="average"
                      name={t("ins.averageMm")}
                      fill="var(--color-muted-foreground)"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">{t("ins.waterLevels")}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={waterLevelTrend} margin={{ left: -18, right: 8, top: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                    <XAxis dataKey="time" stroke="var(--color-muted-foreground)" fontSize={12} />
                    <YAxis stroke="var(--color-muted-foreground)" fontSize={12} unit="m" />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Line
                      type="monotone"
                      dataKey="level"
                      name={t("ins.levelM")}
                      stroke="var(--color-primary)"
                      strokeWidth={3}
                      dot={{ r: 3 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">{t("ins.seasonal")}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={seasonalPattern} margin={{ left: -18, right: 8, top: 8 }}>
                  <defs>
                    <linearGradient id="seasonFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--color-primary)" stopOpacity={0.4} />
                      <stop offset="100%" stopColor="var(--color-primary)" stopOpacity={0.03} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                  <XAxis dataKey="month" stroke="var(--color-muted-foreground)" fontSize={12} />
                  <YAxis stroke="var(--color-muted-foreground)" fontSize={12} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend />
                  <Area
                    type="monotone"
                    dataKey="rainfall"
                    name={t("ins.rainfallMm")}
                    stroke="var(--color-primary)"
                    strokeWidth={2.5}
                    fill="url(#seasonFill)"
                  />
                  <Line
                    type="monotone"
                    dataKey="floodEvents"
                    name={t("ins.floodEvents")}
                    stroke="var(--risk-critical)"
                    strokeWidth={2.5}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">{t("ins.districtCompare")}</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-4">
              {ranked.map((d) => (
                <li key={d.id}>
                  <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                    <span className="font-medium">{lang === "kn" ? d.nameKn : d.name}</span>
                    <div className="flex items-center gap-2">
                      <span className="tabular-nums text-sm">{d.probability}%</span>
                      <RiskBadge level={d.risk} short size="sm" />
                    </div>
                  </div>
                  <ProbabilityBar value={d.probability} level={d.risk} />
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
