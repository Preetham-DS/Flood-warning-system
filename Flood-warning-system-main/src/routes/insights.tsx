import { createFileRoute } from "@tanstack/react-router";
import { BarChart3 } from "lucide-react";

import { AppShell } from "@/components/app-shell";
import { Card, CardContent } from "@/components/ui/card";
import { useApp } from "@/lib/app-state";

export const Route = createFileRoute("/insights")({
  head: () => ({
    meta: [
      { title: "Flood Insights — Karnataka Flood Watch" },
      {
        name: "description",
        content: "Verified historical and environmental data are not connected yet.",
      },
      { property: "og:title", content: "Flood Insights — Karnataka" },
      {
        property: "og:description",
        content: "Verified historical and environmental data are not connected yet.",
      },
    ],
  }),
  component: InsightsPage,
});

function InsightsPage() {
  const { t } = useApp();

  return (
    <AppShell>
      <div className="space-y-6">
        <header className="flex items-center gap-3">
          <BarChart3 className="size-6 text-primary" aria-hidden="true" />
          <h1 className="text-2xl font-semibold sm:text-3xl">{t("ins.title")}</h1>
        </header>

        <Card>
          <CardContent className="pt-6">
            <p>{t("ins.verifiedUnavailable")}</p>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
