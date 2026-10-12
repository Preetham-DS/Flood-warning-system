import { createFileRoute } from "@tanstack/react-router";
import { ShieldAlert } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Card, CardContent } from "@/components/ui/card";
import { useApp } from "@/lib/app-state";

export const Route = createFileRoute("/alerts")({
  head: () => ({
    meta: [
      { title: "Flood Alerts — Karnataka Flood Watch" },
      {
        name: "description",
        content:
          "Verified flood alerts are not connected. Follow official local authorities for current warnings.",
      },
      { property: "og:title", content: "Flood Alerts — Karnataka" },
      {
        property: "og:description",
        content:
          "Verified alerts are not connected yet. Follow official local authorities for current warnings.",
      },
    ],
  }),
  component: AlertsPage,
});

function AlertsPage() {
  const { t } = useApp();

  return (
    <AppShell>
      <div className="space-y-6">
        <header className="flex items-center gap-3">
          <ShieldAlert className="h-7 w-7 text-primary" aria-hidden="true" />
          <h1 className="text-2xl font-semibold">{t("alerts.title")}</h1>
        </header>

        <Card>
          <CardContent className="space-y-3 pt-6">
            <p className="font-medium">{t("alerts.verifiedUnavailable")}</p>
            <p>{t("alerts.noRiskInference")}</p>
            <p>{t("alerts.checkAuthorities")}</p>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
