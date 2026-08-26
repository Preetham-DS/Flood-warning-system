import { createFileRoute } from "@tanstack/react-router";
import { Building2, LifeBuoy, Navigation, Phone, TriangleAlert } from "lucide-react";

import { AppShell } from "@/components/app-shell";
import { DemoTag } from "@/components/risk";
import { SpeakButton } from "@/components/speak-button";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { emergencyContacts, safeLocations } from "@/data/flood-service";
import { useApp } from "@/lib/app-state";

export const Route = createFileRoute("/emergency")({
  head: () => ({
    meta: [
      { title: "Emergency Help & Flood Safety — Karnataka Flood Watch" },
      {
        name: "description",
        content:
          "Emergency contacts, nearby safe locations, evacuation guidance and a flood safety guide in English and Kannada.",
      },
      { property: "og:title", content: "Emergency Help & Flood Safety Guide" },
      {
        property: "og:description",
        content: "What to do before, during and after a flood — in English and Kannada.",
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

        <div className="flex items-start gap-3 rounded-xl border border-risk-critical/35 bg-risk-critical-soft p-4 text-risk-critical">
          <TriangleAlert className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
          <p className="font-medium" lang={lang}>
            {t("em.demoNumber")} — {t("common.demoData")}
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Phone className="size-5 text-primary" aria-hidden="true" />
              {t("em.contacts")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="grid gap-3 sm:grid-cols-2">
              {emergencyContacts.map((c) => (
                <li key={c.id} className="rounded-lg border border-border bg-panel p-4">
                  <p className="font-semibold">{t(c.labelKey)}</p>
                  <p className="mt-1 font-mono text-lg tabular-nums">{c.number}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{t(c.noteKey)}</p>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <div className="grid gap-5 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Building2 className="size-5 text-primary" aria-hidden="true" />
                {t("em.safeLocations")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-3">
                {safeLocations.map((s) => (
                  <li key={s.id} className="rounded-lg border border-border p-3">
                    <p className="font-medium">{lang === "kn" ? s.nameKn : s.nameEn}</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {t(`type.${s.typeKey}`)} · {s.distanceKm} km {t("em.away")} · {t("em.capacity")}{" "}
                      {s.capacity}
                    </p>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Navigation className="size-5 text-primary" aria-hidden="true" />
                {t("em.evacuation")}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="font-semibold">{t("em.route")}</p>
              <ol className="space-y-3">
                {t("em.routeBody")
                  .split(/[.।]\s+/)
                  .map((part) => part.trim())
                  .filter(Boolean)
                  .map((part, i) => (
                    <li key={i} className="flex gap-3 rounded-lg border border-border bg-panel p-3">
                      <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
                        {i + 1}
                      </span>
                      <p className="text-sm leading-relaxed" lang={lang}>
                        {part}
                      </p>
                    </li>
                  ))}
              </ol>
              <SpeakButton text={t("em.routeBody")} />
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">{t("em.guide")}</CardTitle>
          </CardHeader>
          <CardContent>
            <Accordion type="single" collapsible defaultValue="em.during">
              {guide.map((g) => (
                <AccordionItem key={g.key} value={g.key}>
                  <AccordionTrigger className="text-base font-semibold">{t(g.key)}</AccordionTrigger>
                  <AccordionContent className="space-y-3">
                    <p className={lang === "kn" ? "text-lg leading-relaxed" : "text-base leading-relaxed"} lang={lang}>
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
