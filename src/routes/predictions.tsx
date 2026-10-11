import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Brain } from "lucide-react";
import { z } from "zod";

import { AppShell } from "@/components/app-shell";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { getKarnatakaDistrict, karnatakaDistricts } from "@/data/karnataka-districts";
import { useApp } from "@/lib/app-state";

const searchSchema = z.object({ district: z.string().optional() });

export const Route = createFileRoute("/predictions")({
  validateSearch: searchSchema,
  head: () => ({
    meta: [
      { title: "Flood Predictions — Karnataka Flood Watch" },
      {
        name: "description",
        content: "Verified flood predictions are not available yet.",
      },
      { property: "og:title", content: "Flood Predictions" },
      {
        property: "og:description",
        content: "Verified flood predictions are not available yet.",
      },
    ],
  }),
  component: PredictionsPage,
});

function PredictionsPage() {
  const { t, lang, districtId } = useApp();
  const search = Route.useSearch();
  const [activeId, setActiveId] = useState(search.district || districtId);
  const district = getKarnatakaDistrict(activeId);

  return (
    <AppShell>
      <div className="space-y-6">
        <header className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="flex items-center gap-2 text-2xl font-semibold sm:text-3xl">
              <Brain className="size-6 text-primary" aria-hidden="true" />
              {t("pred.title")}
            </h1>
          </div>
          <div className="space-y-1.5">
            <Label
              htmlFor="pred-district"
              className="text-xs uppercase tracking-wide text-muted-foreground"
            >
              {t("common.district")}
            </Label>
            <Select value={district?.id ?? ""} onValueChange={setActiveId}>
              <SelectTrigger id="pred-district" className="min-h-11 w-[13rem]">
                <SelectValue placeholder={t("pred.chooseDistrict")} />
              </SelectTrigger>
              <SelectContent>
                {karnatakaDistricts.map((d) => (
                  <SelectItem key={d.id} value={d.id}>
                    {lang === "kn" ? d.nameKn ?? d.name : d.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </header>

        <Card>
          <CardContent className="pt-6">
            <p className="text-muted-foreground">
              {district ? t("pred.verifiedUnavailable") : t("pred.chooseDistrict")}
            </p>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
