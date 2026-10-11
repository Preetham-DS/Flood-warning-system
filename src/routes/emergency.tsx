import { createFileRoute } from "@tanstack/react-router";
import { LifeBuoy } from "lucide-react";

import { AppShell } from "@/components/app-shell";
import { DemoTag } from "@/components/risk";
import { SpeakButton } from "@/components/speak-button";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useApp } from "@/lib/app-state";

export const Route = createFileRoute("/emergency")({
  head: () => ({
    meta: [
      { title: "Emergency Help & Flood Safety — Karnataka Flood Watch" },
      {
        name: "description",
        content:
          "General flood preparedness guidance. Verified local emergency contacts and safe locations are not connected yet.",
      },
      { property: "og:title", content: "Emergency Help & Flood Safety Guide" },
      {
        property: "og:description",
        content: "General flood preparedness guidance in English and Kannada.",
      },
    ],
  }),
  component: EmergencyPage,
});

function EmergencyPage() {
  const { t, lang } = useApp();
  const guide = [
    { key: "em.before", body: "em.beforeBody" },
    { key: "em.during", body: "em.duringBody" },
    { key: "em.after", body: "em.afterBody" },
  ];

  return (
    <AppShell>
      <div className="space-y-6">
        <header className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="flex items-center gap-2 text-2xl font-semibold sm:text-3xl">
              <LifeBuoy className="size-6 text-primary" aria-hidden="true" />
              {t("em.title")}
            </h1>
            <p className="mt-1 text-muted-foreground">{t("about.disclaimer")}</p>
          </div>
          <DemoTag />
        </header>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">{t("em.localInfoTitle")}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">{t("em.localInfoUnavailable")}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">{t("em.guide")}</CardTitle>
          </CardHeader>
          <CardContent>
            <Accordion type="single" collapsible defaultValue="em.during">
              {guide.map((g) => (
                <AccordionItem key={g.key} value={g.key}>
                  <AccordionTrigger className="text-base font-semibold">
                    {t(g.key)}
                  </AccordionTrigger>
                  <AccordionContent className="space-y-3">
                    <p
                      className={
                        lang === "kn" ? "text-lg leading-relaxed" : "text-base leading-relaxed"
                      }
                      lang={lang}
                    >
                      {t(g.body)}
                    </p>
                    <SpeakButton text={`${t(g.key)}. ${t(g.body)}`} />
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
