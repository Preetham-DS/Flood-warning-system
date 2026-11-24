import { createFileRoute, Link } from "@tanstack/react-router";
import { AlertCircle, ChevronDown, Crosshair, Plus } from "lucide-react";
import { predictFloodSeverity } from "@/lib/severity-api";
import { AppShell } from "@/components/app-shell";
import { LocationDialog } from "@/components/location-dialog";
import { Button } from "@/components/ui/button";
import { useApp } from "@/lib/app-state";
import { fetchRainfallHistory, type RainfallSummary } from "@/lib/environment-api";
import { useEnvironmentalData } from "@/lib/use-environmental-data";
import { useEffect, useState } from "react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Flood Safety Overview — FloodWatch" },
      {
        name: "description",
        content:
          "Local flood conditions, community updates, and practical guidance for Karnataka districts.",
      },
      { property: "og:title", content: "Flood Safety Overview — FloodWatch" },
      {
        property: "og:description",
        content:
          "Local conditions, community updates, and practical guidance for your area.",
      },
    ],
  }),
  component: HomePage,
});

function HomePage() {
  const { t, lang, selectedDistrict, districtId } = useApp();
  const [rainfallSummary, setRainfallSummary] =
    useState<RainfallSummary | null>(null);
  const [rainfallHistoryLoading, setRainfallHistoryLoading] =
    useState(false);
  const [rainfallHistoryError, setRainfallHistoryError] = useState(false);
  const [rainfallHistoryRequest, setRainfallHistoryRequest] = useState(0);

  useEffect(() => {
    if (!districtId) {
      setRainfallSummary(null);
      setRainfallHistoryError(false);
      setRainfallHistoryLoading(false);
      return;
    }

    const controller = new AbortController();
    let active = true;
    setRainfallHistoryLoading(true);
    setRainfallSummary(null);
    setRainfallHistoryError(false);

    fetchRainfallHistory(districtId, controller.signal)
      .then((summary) => {
        if (active) setRainfallSummary(summary);
      })
      .catch(() => {
        if (active && !controller.signal.aborted) {
          setRainfallHistoryError(true);
        }
      })
      .finally(() => {
        if (active) setRainfallHistoryLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [districtId, rainfallHistoryRequest]);

  const {
    data: environmentalData,
    loading: environmentalLoading,
    error: environmentalError,
    retry: retryEnvironmental,
  } =
    useEnvironmentalData(selectedDistrict?.id ?? "");
  const canRetryPrecipitation =
    Boolean(environmentalError || environmentalData?.precipitation.status === "error") &&
    !environmentalLoading;
  const canRetryRiver =
    !environmentalError &&
    environmentalData?.river_level.status === "error" &&
    !environmentalLoading;
  const [severityResult, setSeverityResult] = useState<
    Awaited<ReturnType<typeof predictFloodSeverity>> | null
  >(null);

  const [severityLoading, setSeverityLoading] = useState(false);
  const [severityError, setSeverityError] = useState<string | null>(null);


  async function runSeverityDemo() {
    setSeverityLoading(true);
    setSeverityError(null);
    setSeverityResult(null);

    try {
      const features = {
        event_year: 2020,
        event_month: 7,
        indo_latitude: 15.5,
        indo_longitude: 75.0,
        "Drainage Area": 1000,
        "Catchment Relief": 500,
        "Stream Order": 4,
        "Maximal Flow Length": 100,
        "Downvalley Length": 80,
        "Catchment Length": 90,
        "Catchment Perimeter": 200,
        "Sinuosity Index": 1.2,
        "Form Factor": 0.4,
        "Relief Ratio": 0.05,
        "Circularity Ratio": 0.6,
        "Drainage Density": 2,
        "Annual Mean Temperature": 27,
        "Annual Precipitation": 1200,
        "Precipitation Seasonality": 20,
        "Population Density": 300,
        "Road Density": 1.5,
        "Urban percentage": 10,
        indo_state: "Karnataka",
        indo_basin: "Krishna",
        "KoppenGeiger Climate Type": "Aw",
        "Land cover": "Cropland",
        "Soil type": "Loamy",
        "lithology type": "Mixed",
      };

      const result = await predictFloodSeverity(features);
      setSeverityResult(result);
    } catch (error) {
      setSeverityError(
        error instanceof Error
          ? error.message
          : "Prediction request failed."
      );
    } finally {
      setSeverityLoading(false);
    }
  }



  return (
    <AppShell>
      {/* ===================== DESKTOP VIEW ===================== */}
      <div className="hidden space-y-6 lg:block">
        {/* Header Title & Subtitle */}
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            {t("home.overviewTitle")}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {t("home.overviewSubtitle")}
          </p>
        </div>

        {/* Card: YOUR AREA */}
        <div className="flex items-center justify-between rounded-xl border border-slate-200/90 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-card">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              {t("home.yourArea")}
            </p>
            <p className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
              {selectedDistrict
                ? lang === "kn"
                  ? selectedDistrict.nameKn ?? selectedDistrict.name
                  : selectedDistrict.name
                : t("home.selectYourDistrict")}
            </p>
          </div>
          <LocationDialog
            trigger={
              <Button className="min-h-10 rounded-lg bg-[#009688] px-5 text-sm font-semibold text-white hover:bg-[#00897b]">
                {selectedDistrict ? t("home.changeArea") : t("home.chooseArea")}
              </Button>
            }
          />
        </div>

        {/* Alert banner: Live flood information is not available yet */}
        <div className="flex items-start gap-3.5 rounded-xl border border-blue-100 bg-[#edf5fd] p-4 text-slate-800 dark:border-blue-900/40 dark:bg-blue-950/20 dark:text-blue-100">
          <div className="mt-0.5 h-10 w-1 shrink-0 rounded-full bg-[#1e40af] dark:bg-blue-400" />
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              {t("home.liveInfoNotAvailable")}
            </h2>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
              {t("home.liveInfoNotice")}
            </p>
          </div>
        </div>

        {/* 3 Metric Cards */}
        <div className="grid grid-cols-3 gap-5">
          {/* FLOOD RISK */}
          <div className="rounded-xl border border-slate-200/90 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-card">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              {t("home.floodRisk")}
            </p>
            <p className="mt-2 text-2xl font-bold text-[#009688]">
              {t("home.notAvailable")}
            </p>
            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
              {t("home.noVerifiedRisk")}
            </p>
          </div>


          {/* RAINFALL */}
          <div className="rounded-xl border border-slate-200/90 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-card">

            <p className="mt-2 text-2xl font-bold text-slate-700 dark:text-slate-200">
              {environmentalLoading
                ? t("common.loading")
                : environmentalError
                  ? t("home.notAvailable")
                  : environmentalData?.precipitation.status === "available" ||
                    environmentalData?.precipitation.status === "stale"
                    ? `${environmentalData.precipitation.value ?? "—"} ${environmentalData.precipitation.unit ?? "mm"}`
                    : t("home.notAvailable")}
            </p>
            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
              {environmentalError || environmentalData?.precipitation.status === "error"
                ? t("home.environmentError")
                : environmentalData?.precipitation.note ??
                "Select a district to check precipitation data."}
            </p>
            {canRetryPrecipitation && (
              <Button type="button" variant="outline" onClick={retryEnvironmental}>
                {t("area.retryReadings")}
              </Button>
            )}

            <div className="mt-4 grid grid-cols-3 gap-2">
              {[
                {
                  label: t("home.rainfall24"),
                  value: rainfallSummary?.last_24_hours_mm,
                },
                {
                  label: t("home.rainfall72"),
                  value: rainfallSummary?.last_72_hours_mm,
                },
                {
                  label: t("home.rainfall7days"),
                  value: rainfallSummary?.last_7_days_mm,
                },
              ].map((item) => (
                <div
                  key={item.label}
                  className="rounded-lg bg-slate-100 p-2 dark:bg-slate-800"
                >
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {item.label}
                  </p>
                  <p className="mt-1 font-semibold text-slate-700 dark:text-slate-200">
                    {rainfallHistoryLoading
                      ? t("common.loading")
                      : item.value != null
                        ? `${item.value} mm`
                        : t("home.notAvailable")}
                  </p>
                </div>
              ))}
            </div>
            {rainfallHistoryError && (
              <div className="mt-3 space-y-2" role="alert">
                <p className="text-sm text-destructive">{t("home.rainfallHistoryError")}</p>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setRainfallHistoryRequest((request) => request + 1)}
                >
                  {t("area.retryReadings")}
                </Button>
              </div>
            )}

            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
              Estimated rainfall at one representative point, not district-wide
              measurements.
            </p>
          </div>



        {/* RIVER LEVEL */}
        <div className="rounded-xl border border-slate-200/90 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-card">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            {t("home.riverLevel")}
          </p>

          <p className="mt-2 text-2xl font-bold text-slate-700 dark:text-slate-200">
            {environmentalLoading
              ? t("common.loading")
              : environmentalError
                ? t("home.notAvailable")
                : environmentalData?.river_level.status === "available"
                  ? `${environmentalData.river_level.value ?? "—"} ${environmentalData.river_level.unit ?? ""}`
                  : environmentalData?.river_level.status === "unverified"
                    ? t("area.statusUnverified")
                    : t("home.noReading")}
          </p>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            {environmentalError || environmentalData?.river_level.status === "error"
              ? t("home.environmentError")
              : environmentalData?.river_level.note ??
              "Select a district to check river-level data."}
          </p>
          {canRetryRiver && (
            <Button type="button" variant="outline" onClick={retryEnvironmental}>
              {t("area.retryReadings")}
            </Button>
          )}

        </div>
      </div>

      {/* Experimental severity model panel
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 dark:border-amber-900/50 dark:bg-amber-950/20">
        <h2 className="text-lg font-bold text-amber-900 dark:text-amber-200">
          Experimental Flood Severity Model
        </h2>

        <p className="mt-2 text-sm text-amber-800 dark:text-amber-300">
          Demonstration only. This model classifies severity among recorded flood
          events; it does not predict whether a flood will occur. The test uses
          illustrative inputs, not live measurements for your selected district.
        </p>

        <Button
          type="button"
          onClick={runSeverityDemo}
          disabled={severityLoading}
          className="mt-4 rounded-lg bg-[#009688] px-4 text-white hover:bg-[#00897b]"
        >
          {severityLoading ? "Running test..." : "Run experimental test"}
        </Button>

        {severityError && (
          <p className="mt-3 text-sm text-red-700 dark:text-red-300">
            {severityError}
          </p>
        )}

        {severityResult && (
          <div className="mt-4 space-y-2 rounded-lg border border-amber-200 bg-white p-4 dark:border-amber-900 dark:bg-card">
            <p className="font-semibold text-slate-900 dark:text-white">
              Test result: {severityResult.predicted_severity}
            </p>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Flood probability:{" "}
              {(severityResult.flood_probability * 100).toFixed(1)}%
            </p>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Severe flood probability:{" "}
              {(severityResult.severe_flood_probability * 100).toFixed(1)}%
            </p>
            <p className="text-xs text-amber-800 dark:text-amber-300">
              Experimental result only — not a live warning or safety assessment.
            </p>
          </div>
        )}
      </div>
      */}
      {/* 2 Action Cards */}
      <div className="grid grid-cols-2 gap-5">
        {/* Community updates */}
        <div className="flex flex-col justify-between rounded-xl border border-slate-200/90 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-card">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              {t("home.communityUpdates")}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {t("home.communityBody")}
            </p>
          </div>
          <div className="mt-6">
            <Button
              asChild
              className="min-h-10 rounded-lg bg-[#009688] px-4 text-sm font-semibold text-white hover:bg-[#00897b]"
            >
              <Link to="/community">{t("home.reportIssue")}</Link>
            </Button>
            <p className="mt-3 text-xs text-slate-400 dark:text-slate-500">
              {t("home.reportsFootnote")}
            </p>
          </div>
        </div>

        {/* Be ready before flooding */}
        <div className="flex flex-col justify-between rounded-xl border border-slate-200/90 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-card">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              {t("home.beReady")}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {t("home.beReadyBody")}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <span className="rounded-full bg-[#e6f4f2] px-3 py-1 text-xs font-semibold text-[#009688] dark:bg-teal-950/60 dark:text-teal-300">
                {t("home.householdPlan")}
              </span>
              <span className="rounded-full bg-[#e6f4f2] px-3 py-1 text-xs font-semibold text-[#009688] dark:bg-teal-950/60 dark:text-teal-300">
                {t("home.officialUpdates")}
              </span>
            </div>
          </div>
          <div className="mt-6">
            <Button
              asChild
              className="min-h-10 rounded-lg bg-[#009688] px-4 text-sm font-semibold text-white hover:bg-[#00897b]"
            >
              <Link to="/emergency">{t("home.openSafetyGuide")}</Link>
            </Button>
          </div>
        </div>
      </div>

      {/* Danger callout */}
      <div className="flex items-start gap-3.5 rounded-xl border border-amber-200/80 bg-[#fef9ee] p-4 text-amber-900 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-amber-200">
        <div className="mt-0.5 h-10 w-1 shrink-0 rounded-full bg-[#d97706] dark:bg-amber-400" />
        <div>
          <h2 className="text-sm font-bold text-[#92400e] dark:text-amber-300">
            {t("home.dangerHeading")}
          </h2>
          <p className="mt-0.5 text-xs text-[#78350f] dark:text-amber-200">
            {t("home.dangerBody")}
          </p>
        </div>
      </div>
    </div>

      {/* ===================== MOBILE VIEW ===================== */ }
  <div className="block space-y-5 pb-6 lg:hidden">
    {/* YOUR AREA card */}
    <LocationDialog
      trigger={
        <button
          type="button"
          className="flex w-full items-center justify-between rounded-xl border border-slate-200/90 bg-white p-4 text-left shadow-xs transition-colors hover:border-slate-300 dark:border-slate-800 dark:bg-card"
        >
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              {t("home.yourArea")}
            </p>
            <p className="mt-1 text-base font-bold text-slate-900 dark:text-white">
              {selectedDistrict
                ? lang === "kn"
                  ? selectedDistrict.nameKn ?? selectedDistrict.name
                  : selectedDistrict.name
                : t("home.chooseDistrict")}
            </p>
          </div>
          <ChevronDown
            className="size-5 text-slate-400 dark:text-slate-500"
            aria-hidden="true"
          />
        </button>
      }
    />

    {/* Section: Flood information */}
    <div>
      <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
        {t("home.floodInfo")}
      </h1>
      <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
        {t("home.floodInfoSub")}
      </p>
    </div>

    {/* Card: CURRENT FLOOD-RISK INFORMATION */}
    <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-card">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
        {t("home.currentFloodRiskInfo")}
      </p>
      <div className="mt-3">
        <span className="inline-block rounded-full bg-[#fef3c7] px-3 py-1 text-xs font-bold text-[#92400e] dark:bg-amber-950/80 dark:text-amber-300">
          {t("home.dataNotConnected")}
        </span>
      </div>
      <h2 className="mt-3 text-lg font-bold text-slate-900 dark:text-white">
        {t("home.localRiskWillAppear")}
      </h2>
      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
        {t("home.localRiskDisclaimer")}
      </p>
    </div>

    {/* Mobile environmental readings */}
    <div className="grid grid-cols-2 gap-3">
      <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-card">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
          {t("home.rainfall")}
        </p>
        <p className="mt-2 text-xl font-bold text-slate-900 dark:text-white">
          {environmentalLoading
            ? t("common.loading")
            : environmentalError
              ? t("home.notAvailable")
              : environmentalData?.precipitation.status === "available" ||
                environmentalData?.precipitation.status === "stale"
                ? `${environmentalData.precipitation.value ?? "—"} ${environmentalData.precipitation.unit ?? "mm"}`
                : t("home.notAvailable")}
        </p>
        <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
          {environmentalData?.precipitation.note ??
            (environmentalError || environmentalData?.precipitation.status === "error"
              ? t("home.environmentError")
              : "Select a district to check precipitation data.")}
        </p>
        {canRetryPrecipitation && (
          <Button type="button" variant="outline" className="mt-3" onClick={retryEnvironmental}>
            {t("area.retryReadings")}
          </Button>
        )}
      </div>

      <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-card">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
          {t("home.riverLevel")}
        </p>
        <p className="mt-2 text-xl font-bold text-slate-900 dark:text-white">
          {environmentalLoading
            ? t("common.loading")
            : environmentalError
              ? t("home.notAvailable")
              : environmentalData?.river_level.status === "available"
                ? `${environmentalData.river_level.value ?? "—"} ${environmentalData.river_level.unit ?? ""}`
                : environmentalData?.river_level.status === "unverified"
                  ? t("area.statusUnverified")
                  : t("home.noReading")}
        </p>
        <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
          {environmentalData?.river_level.note ??
            (environmentalError || environmentalData?.river_level.status === "error"
              ? t("home.environmentError")
              : "Select a district to check river-level data.")}
        </p>
        {canRetryRiver && (
          <Button type="button" variant="outline" className="mt-3" onClick={retryEnvironmental}>
            {t("area.retryReadings")}
          </Button>
        )}
      </div>
    </div>

    <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-card">
      <h2 className="font-semibold text-slate-900 dark:text-white">
        {t("home.rainfallHistory")}
      </h2>
      <div className="mt-3 grid grid-cols-3 gap-2">
        {[
          { label: t("home.rainfall24"), value: rainfallSummary?.last_24_hours_mm },
          { label: t("home.rainfall72"), value: rainfallSummary?.last_72_hours_mm },
          { label: t("home.rainfall7days"), value: rainfallSummary?.last_7_days_mm },
        ].map((item) => (
          <div key={item.label} className="rounded-lg bg-slate-100 p-2 dark:bg-slate-800">
            <p className="text-xs text-slate-500 dark:text-slate-400">{item.label}</p>
            <p className="mt-1 font-semibold text-slate-700 dark:text-slate-200">
              {rainfallHistoryLoading
                ? t("common.loading")
                : item.value != null
                  ? `${item.value} mm`
                  : t("home.notAvailable")}
            </p>
          </div>
        ))}
      </div>
      {rainfallHistoryError && (
        <div className="mt-3 space-y-2" role="alert">
          <p className="text-sm text-destructive">{t("home.rainfallHistoryError")}</p>
          <Button
            type="button"
            variant="outline"
            onClick={() => setRainfallHistoryRequest((request) => request + 1)}
          >
            {t("area.retryReadings")}
          </Button>
        </div>
      )}
    </div>


    {/* Section: Quick access */}
    <div>
      <h2 className="text-lg font-bold text-slate-900 dark:text-white">
        {t("home.quickAccess")}
      </h2>
      <div className="mt-3 grid grid-cols-3 gap-3">
        {/* Risk map */}
        <Link
          to="/risk-map"
          className="flex aspect-square flex-col justify-between rounded-xl border border-slate-200/90 bg-white p-4 shadow-xs transition-colors hover:border-slate-300 dark:border-slate-800 dark:bg-card"
        >
          <Crosshair className="size-5 text-[#009688]" aria-hidden="true" />
          <span className="text-sm font-bold text-slate-900 dark:text-white">
            {t("nav.map")}
          </span>
        </Link>

        {/* Alerts */}
        <Link
          to="/alerts"
          className="flex aspect-square flex-col justify-between rounded-xl border border-slate-200/90 bg-white p-4 shadow-xs transition-colors hover:border-slate-300 dark:border-slate-800 dark:bg-card"
        >
          <AlertCircle className="size-5 text-[#009688]" aria-hidden="true" />
          <span className="text-sm font-bold text-slate-900 dark:text-white">
            {t("nav.alerts")}
          </span>
        </Link>

        {/* Emergency */}
        <Link
          to="/emergency"
          className="flex aspect-square flex-col justify-between rounded-xl border border-slate-200/90 bg-white p-4 shadow-xs transition-colors hover:border-slate-300 dark:border-slate-800 dark:bg-card"
        >
          <Plus className="size-5 text-[#009688]" aria-hidden="true" />
          <span className="text-sm font-bold text-slate-900 dark:text-white">
            {t("nav.emergency")}
          </span>
        </Link>
      </div>
    </div>

    {/* Section: Area updates */}
    <div>
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
          {t("home.areaUpdates")}
        </h2>
        <Link
          to="/community"
          className="text-sm font-semibold text-[#009688] hover:underline"
        >
          {t("home.seeAll")}
        </Link>
      </div>
      <div className="mt-3 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-card">
        <h3 className="text-base font-bold text-slate-900 dark:text-white">
          {t("home.noVerifiedUpdates")}
        </h3>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          {t("home.updatesWillAppear")}
        </p>
      </div>
    </div>
  </div>
    </AppShell >
  );
}
