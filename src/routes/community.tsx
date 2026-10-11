import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Image as ImageIcon, MapPin, Megaphone, Users } from "lucide-react";
import { toast } from "sonner";

import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { karnatakaDistricts } from "@/data/karnataka-districts";
import type { ReportType } from "@/data/flood-demo-service";
import { useApp } from "@/lib/app-state";

export const Route = createFileRoute("/community")({
  head: () => ({
    meta: [
      { title: "Community Reports — Karnataka Flood Watch" },
      {
        name: "description",
        content:
          "Submit a local observation for this browser session. Reports are not sent to authorities or responders and are not independently verified.",
      },
      { property: "og:title", content: "Community Reports — Karnataka" },
      {
        property: "og:description",
        content:
          "Session-only reports are not sent to authorities or responders and are not independently verified.",
      },
    ],
  }),
  component: CommunityPage,
});

const reportTypes: ReportType[] = [
  "floodedRoad",
  "risingWater",
  "blockedDrainage",
  "fallenTree",
  "damagedInfra",
  "peopleNeedHelp",
  "other",
];

function CommunityPage() {
  const { t, lang, area, reports, addReport } = useApp();
  const [type, setType] = useState<ReportType>("floodedRoad");
  const [reportDistrict, setReportDistrict] = useState("");
  const [place, setPlace] = useState(area);
  const [description, setDescription] = useState("");
  const [photoName, setPhotoName] = useState<string | null>(null);

  // The existing session store also contains preloaded demo reports. New reports
  // use Date.now() in their IDs, so only those are shown in this page's feed.
  const sessionReports = reports.filter((report) => /^r-\d{13}$/.test(report.id));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportDistrict) {
      toast.error(t("home.chooseArea"));
      return;
    }
    if (description.trim().length < 5) {
      toast.error(t("com.needDescription"));
      return;
    }
    addReport({
      type,
      area: place || area,
      description: description.trim(),
      districtId: reportDistrict,
    });
    setDescription("");
    setPhotoName(null);
    toast.success(t("com.submitted"));
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <header className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="flex items-center gap-2 text-2xl font-semibold sm:text-3xl">
              <Users className="size-6 text-primary" aria-hidden="true" />
              {t("com.title")}
            </h1>
            <p className="mt-1 max-w-2xl text-muted-foreground">{t("com.subtitle")}</p>
          </div>
        </header>

        <Card>
          <CardContent className="space-y-2 pt-5">
            <p className="font-medium">{t("com.sessionNotice")}</p>
          </CardContent>
        </Card>

        <div className="grid gap-5 lg:grid-cols-[1fr_1.3fr]">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Megaphone className="size-5 text-primary" aria-hidden="true" />
                {t("com.report")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={submit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="rep-district">{t("common.district")}</Label>
                  <Select value={reportDistrict} onValueChange={setReportDistrict}>
                    <SelectTrigger id="rep-district" className="min-h-11">
                      <SelectValue placeholder={t("home.chooseArea")} />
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

                <div className="space-y-2">
                  <Label htmlFor="rep-place">{t("common.village")}</Label>
                  <Input
                    id="rep-place"
                    className="min-h-11"
                    value={place}
                    onChange={(e) => setPlace(e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="rep-type">{t("com.type")}</Label>
                  <Select value={type} onValueChange={(v) => setType(v as ReportType)}>
                    <SelectTrigger id="rep-type" className="min-h-11">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {reportTypes.map((rt) => (
                        <SelectItem key={rt} value={rt}>
                          {t(`rt.${rt}`)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="rep-desc">{t("com.description")}</Label>
                  <Textarea
                    id="rep-desc"
                    rows={4}
                    placeholder={t("com.descriptionPlaceholder")}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="rep-photo" className="flex items-center gap-2">
                    <ImageIcon className="size-4" aria-hidden="true" />
                    {t("com.photo")}
                  </Label>
                  <Input
                    id="rep-photo"
                    type="file"
                    accept="image/*"
                    className="min-h-11"
                    onChange={(e) => setPhotoName(e.target.files?.[0]?.name ?? null)}
                  />
                  {photoName ? <p className="text-xs text-muted-foreground">{photoName}</p> : null}
                </div>

                <Button type="submit" className="min-h-11 w-full" disabled={!reportDistrict}>
                  {t("com.submit")}
                </Button>
              </form>
            </CardContent>
          </Card>

          <section aria-labelledby="feed-heading" className="space-y-4">
            <h2 id="feed-heading" className="text-xl font-semibold">
              {t("com.sessionFeed")} ({sessionReports.length})
            </h2>
            {sessionReports.length === 0 ? (
              <Card>
                <CardContent className="py-8 text-center text-muted-foreground">
                  {t("com.noSessionReports")}
                </CardContent>
              </Card>
            ) : (
              <ul className="space-y-3">
                {sessionReports.map((r) => (
                  <li key={r.id} className="panel-surface p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-base font-semibold">{t(`rt.${r.type}`)}</p>
                      <span className="rounded-full border border-border bg-secondary px-2.5 py-0.5 text-xs font-semibold text-muted-foreground">
                        {t("com.sessionUnverified")}
                      </span>
                    </div>
                    <p className="mt-2 flex items-center gap-1.5 text-sm text-muted-foreground">
                      <MapPin className="size-4 text-primary" aria-hidden="true" />
                      {lang === "kn" ? r.areaKn : r.areaEn}
                      <span aria-hidden="true">·</span>
                      {r.minutesAgo === 0
                        ? t("com.justNow")
                        : `${r.minutesAgo} ${t("common.minutesAgo")}`}
                    </p>
                    <p className="mt-2 leading-relaxed" lang={lang}>
                      {lang === "kn" ? r.descriptionKn : r.descriptionEn}
                    </p>
                    <div className="mt-3">
                      <Button variant="outline" className="min-h-11" asChild>
                        <Link to="/risk-map">{t("common.viewLocation")}</Link>
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </AppShell>
  );
}
