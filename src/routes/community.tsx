import { useCallback, useEffect, useState, type FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { MapPin, Megaphone, Users } from "lucide-react";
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
import { karnatakaDistricts, getKarnatakaDistrict } from "@/data/karnataka-districts";
import { AuthApiError } from "@/lib/auth-api";
import {
  createCommunityReport,
  fetchCommunityReports,
  withdrawCommunityReport,
  type CommunityReport,
  type CommunityReportType,
} from "@/lib/community-api";
import { useApp } from "@/lib/app-state";
import { useAuth } from "@/lib/auth-state";

export const Route = createFileRoute("/community")({
  head: () => ({
    meta: [
      { title: "Community Reports — Karnataka Flood Watch" },
      {
        name: "description",
        content: "Submit an unverified community observation for review.",
      },
    ],
  }),
  component: CommunityPage,
});

const reportTypes: CommunityReportType[] = [
  "floodedRoad",
  "risingWater",
  "blockedDrainage",
  "fallenTree",
  "damagedInfra",
  "peopleNeedHelp",
  "other",
];

function CommunityPage() {
  const { t, lang, area } = useApp();
  const { user, loading: authLoading } = useAuth();
  const [type, setType] = useState<CommunityReportType>("floodedRoad");
  const [reportDistrict, setReportDistrict] = useState("");
  const [place, setPlace] = useState(area);
  const [description, setDescription] = useState("");
  const [reports, setReports] = useState<CommunityReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [withdrawingId, setWithdrawingId] = useState<number | null>(null);

  const refreshReports = useCallback(async () => {
    try {
      setReports(await fetchCommunityReports());
      setLoadError(false);
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshReports();
  }, [refreshReports]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user || !reportDistrict || description.trim().length < 5 || submitting) return;
    setSubmitting(true);
    try {
      await createCommunityReport({
        district_id: reportDistrict,
        report_type: type,
        area: place.trim(),
        description: description.trim(),
        language: lang,
      });
      setDescription("");
      toast.success(t("com.saved"));
      await refreshReports();
    } catch (error) {
      const message =
        error instanceof AuthApiError && error.status === 401
          ? t("com.loginRequired")
          : t("com.submitError");
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  }

  async function withdraw(report: CommunityReport) {
    if (!report.can_withdraw || withdrawingId !== null) return;
    if (!window.confirm(t("com.withdrawConfirm"))) return;
    setWithdrawingId(report.id);
    try {
      await withdrawCommunityReport(report.id);
      toast.success(t("com.withdrawn"));
      await refreshReports();
    } catch {
      toast.error(t("com.withdrawError"));
    } finally {
      setWithdrawingId(null);
    }
  }

  const reportAge = (submittedAt: string) => {
    const minutes = Math.max(0, Math.floor((Date.now() - Date.parse(submittedAt)) / 60_000));
    return minutes === 0 ? t("com.justNow") : `${minutes} ${t("common.minutesAgo")}`;
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <header>
          <h1 className="flex items-center gap-2 text-2xl font-semibold sm:text-3xl">
            <Users className="size-6 text-primary" aria-hidden="true" />
            {t("com.title")}
          </h1>
          <p className="mt-1 max-w-2xl text-muted-foreground">{t("com.subtitle")}</p>
        </header>

        <Card>
          <CardContent className="space-y-2 pt-5">
            <p className="font-medium">{t("com.persistentNotice")}</p>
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
              {authLoading ? (
                <p className="text-muted-foreground" role="status">{t("common.loading")}</p>
              ) : user ? (
                <form onSubmit={(event) => void submit(event)} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="rep-district">{t("common.district")}</Label>
                    <Select value={reportDistrict} onValueChange={setReportDistrict}>
                      <SelectTrigger id="rep-district" className="min-h-11">
                        <SelectValue placeholder={t("home.chooseArea")} />
                      </SelectTrigger>
                      <SelectContent>
                        {karnatakaDistricts.map((district) => (
                          <SelectItem key={district.id} value={district.id}>
                            {lang === "kn" ? district.nameKn ?? district.name : district.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="rep-place">{t("common.village")}</Label>
                    <Input id="rep-place" className="min-h-11" value={place} maxLength={120} onChange={(event) => setPlace(event.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="rep-type">{t("com.type")}</Label>
                    <Select value={type} onValueChange={(value) => setType(value as CommunityReportType)}>
                      <SelectTrigger id="rep-type" className="min-h-11"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {reportTypes.map((reportType) => (
                          <SelectItem key={reportType} value={reportType}>{t(`rt.${reportType}`)}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="rep-desc">{t("com.description")}</Label>
                    <Textarea id="rep-desc" rows={4} maxLength={2000} placeholder={t("com.descriptionPlaceholder")} value={description} onChange={(event) => setDescription(event.target.value)} />
                  </div>
                  <Button type="submit" className="min-h-11 w-full" disabled={!reportDistrict || description.trim().length < 5 || submitting}>
                    {submitting ? t("common.loading") : t("com.submit")}
                  </Button>
                </form>
              ) : (
                <div className="space-y-3">
                  <p>{t("com.loginRequired")}</p>
                  <div className="flex flex-wrap gap-3">
                    <Button asChild><Link to="/login">{t("nav.login")}</Link></Button>
                    <Button variant="outline" asChild><Link to="/register">{t("nav.register")}</Link></Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <section aria-labelledby="feed-heading" className="space-y-4">
            <h2 id="feed-heading" className="text-xl font-semibold">{t("com.feed")} ({reports.length})</h2>
            {loading ? (
              <Card><CardContent className="py-8 text-center text-muted-foreground" role="status">{t("common.loading")}</CardContent></Card>
            ) : loadError ? (
              <Card><CardContent className="py-8 text-center text-destructive">{t("com.loadError")}</CardContent></Card>
            ) : reports.length === 0 ? (
              <Card><CardContent className="py-8 text-center text-muted-foreground">{t("com.noReports")}</CardContent></Card>
            ) : (
              <ul className="space-y-3">
                {reports.map((report) => {
                  const district = getKarnatakaDistrict(report.district_id);
                  const districtName = district
                    ? lang === "kn" ? district.nameKn ?? district.name : district.name
                    : report.district_id;
                  return (
                    <li key={report.id} className="panel-surface p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-base font-semibold">{t(`rt.${report.report_type}`)}</p>
                        <span className="rounded-full border border-border bg-secondary px-2.5 py-0.5 text-xs font-semibold text-muted-foreground">{t("com.unverifiedReport")}</span>
                      </div>
                      <p className="mt-2 flex items-center gap-1.5 text-sm text-muted-foreground">
                        <MapPin className="size-4 text-primary" aria-hidden="true" />
                        {[report.area, districtName].filter(Boolean).join(", ")}
                        <span aria-hidden="true">·</span>{reportAge(report.submitted_at)}
                      </p>
                      <p className="mt-2 leading-relaxed" lang={report.language}>{report.description}</p>
                      {report.can_withdraw ? (
                        <div className="mt-3">
                          <Button
                            type="button"
                            variant="outline"
                            className="min-h-10"
                            disabled={withdrawingId !== null}
                            onClick={() => void withdraw(report)}
                          >
                            {withdrawingId === report.id ? t("common.loading") : t("com.withdraw")}
                          </Button>
                        </div>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      </div>
    </AppShell>
  );
}
