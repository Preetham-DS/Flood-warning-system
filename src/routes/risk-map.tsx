import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { MapPin } from "lucide-react";
import { toast } from "sonner";

import { AppShell } from "@/components/app-shell";
import { KarnatakaMap } from "@/components/karnataka-map";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { karnatakaDistricts, type KarnatakaDistrict } from "@/data/karnataka-districts";
import { useApp } from "@/lib/app-state";

export const Route = createFileRoute("/risk-map")({
  head: () => ({
    meta: [
      { title: "Karnataka District Map — Flood Watch" },
      {
        name: "description",
        content:
          "Explore Karnataka district boundaries. Verified flood-risk and environmental data are not connected yet.",
      },
      { property: "og:title", content: "Karnataka District Map" },
      {
        property: "og:description",
        content: "Select a district on the Karnataka map; verified local data is not connected yet.",
      },
    ],
  }),
  component: RiskMapPage,
});

function RiskMapPage() {
  const { t, lang, selectedDistrict, setLocation } = useApp();
  const [selected, setSelected] = useState<KarnatakaDistrict | null>(selectedDistrict);

  useEffect(() => {
    setSelected(selectedDistrict);
  }, [selectedDistrict]);

  return (
    <AppShell>
      <div className="space-y-6">
        <header className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold sm:text-3xl">{t("map.title")}</h1>
            <p className="mt-1 max-w-2xl text-muted-foreground">{t("map.subtitle")}</p>
          </div>
        </header>

        <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
          <Card>
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
              <CardTitle className="text-lg">
                {t("map.districts")}: {karnatakaDistricts.length}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <KarnatakaMap
                selectedId={selected?.id ?? ""}
                onSelect={setSelected}
                ariaLabel={t("map.title")}
                className="aspect-[5/6] sm:aspect-[4/3] lg:aspect-[4/5]"
              />
            </CardContent>
          </Card>

          <Card>
            {selected ? (
              <>
                <CardHeader className="gap-1">
                  <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                    <MapPin className="size-4 text-primary" aria-hidden="true" />
                    {t("common.district")}
                  </p>
                  <CardTitle className="text-2xl">
                    {lang === "kn" ? selected.nameKn ?? selected.name : selected.name}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-muted-foreground">{t("map.verifiedDataUnavailable")}</p>
                  <Button
                    variant="outline"
                    className="min-h-11"
                    onClick={() => {
                      setLocation({ districtId: selected.id });
                      toast.success(t("map.setAsMyArea"));
                    }}
                  >
                    {t("map.setAsMyArea")}
                  </Button>
                </CardContent>
              </>
            ) : (
              <CardContent className="pt-6">
                <p className="text-muted-foreground">{t("map.selectPrompt")}</p>
              </CardContent>
            )}
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
