import { createFileRoute } from "@tanstack/react-router";
import { Info } from "lucide-react";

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
        content: "A prototype exploring flood preparedness and community response.",
      },
      { property: "og:title", content: "About the Karnataka Flood Warning Prototype" },
      {
        property: "og:description",
        content: "Project purpose and current prototype status.",
      },
    ],
  }),
  component: AboutPage,
});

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
            <CardTitle className="text-lg">{t("about.status")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p>{t("about.statusPrototype")}</p>
            <p>{t("about.statusLiveData")}</p>
            <p>{t("about.statusWarnings")}</p>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
