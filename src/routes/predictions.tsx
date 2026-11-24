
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
import {
  getKarnatakaDistrict,
  karnatakaDistricts,
} from "@/data/karnataka-districts";
import { useApp } from "@/lib/app-state";
import { getApiBase } from "@/lib/api-base";
import {
  predictFloodSeverity,
  type SeverityPredictionResponse,
} from "@/lib/severity-api";

const searchSchema = z.object({ district: z.string().optional() });

export const Route = createFileRoute("/predictions")({
  validateSearch: searchSchema,
  head: () => ({
    meta: [
      { title: "Flood Severity Model — Karnataka Flood Watch" },
      {
        name: "description",
        content: "Experimental flood severity model testing.",
      },
    ],
  }),
  component: PredictionsPage,
});

function PredictionsPage() {
  const { t, lang, districtId } = useApp();
  const search = Route.useSearch();
  const [activeId, setActiveId] = useState(search.district || districtId);
 {/* const [featuresJson, setFeaturesJson] = useState("");*/}
  const [threshold, setThreshold] = useState("0.35");
  const [result, setResult] =
    useState<SeverityPredictionResponse | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const district = getKarnatakaDistrict(activeId);


  async function handlePredict() {
    if (!activeId) {
      setError("Please select a district first.");
      return;
    }

    setError("");
    setResult(null);
    setLoading(true);

    try {
      const response = await fetch(
        `${getApiBase()}/severity-predictions/auto/${encodeURIComponent(activeId)}`
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail ?? "Unable to generate a prediction for this district."
        );
      }

      // Support either a direct prediction response or a nested one.
      const prediction = data.prediction ?? data;

      if (
        typeof prediction.predicted_severity !== "string" ||
        typeof prediction.flood_probability !== "number" ||
        typeof prediction.severe_flood_probability !== "number"
      ) {
        throw new Error(
          "The backend response does not contain the expected prediction fields."
        );
      }

      setResult({
        ...prediction,
        threshold: prediction.threshold ?? 0.35,
        model_status: prediction.model_status ?? "experimental",
        scope:
          prediction.scope ??
          "Experimental severity classification among recorded flood events.",
        operational_use: prediction.operational_use ?? false,
      } as SeverityPredictionResponse);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to get a prediction from the backend."
      );
    } finally {
      setLoading(false);
    }
  }


  return (
    <AppShell>
      <div className="space-y-6">
        <header className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="flex items-center gap-2 text-2xl font-semibold sm:text-3xl">
              <Brain className="size-6 text-primary" aria-hidden="true" />
              {t("pred.title")}
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Experimental Random Forest severity testing
            </p>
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
          <CardContent className="space-y-4 pt-6">
            <div className="rounded-md border border-amber-500/40 p-4">
              <h2 className="font-semibold">Experimental model only</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                This model classifies severity among recorded flood events.
                It does not predict whether a flood will occur in a district
                and is not approved for operational warnings.
              </p>
            </div>


            <div className="space-y-2 rounded-lg border border-slate-700 p-4">
              <Label>Prediction location</Label>
              <p className="text-sm text-muted-foreground">
                The prediction will use the selected district and the backend's
                available historical catchment features.
              </p>
              <p className="text-sm text-muted-foreground">
                Live rainfall and river readings are displayed separately.
                They are not currently used as inputs to this model.
              </p>
            </div>


            <div className="space-y-2">
              <Label htmlFor="threshold">Severe-flood probability threshold</Label>
              <input
                id="threshold"
                type="number"
                min="0.01"
                max="0.99"
                step="0.01"
                className="min-h-10 w-full rounded-md border bg-background px-3"
                value={threshold}
                onChange={(event) => setThreshold(event.target.value)}
              />
              <p className="text-sm text-muted-foreground">
                Default: 0.35. Lower thresholds can classify more records as
                Severe Flood; this is not a calibrated warning threshold.
              </p>
            </div>

            <button
              type="button"
              onClick={handlePredict}
              disabled={loading || !activeId}
              className="min-h-11 rounded-md bg-primary px-5 py-2 font-medium text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? "Running model..." : "Run experimental prediction"}
            </button>

            {error && (
              <div role="alert" className="rounded-md border border-destructive p-3 text-sm text-destructive">
                {error}
              </div>
            )}
          </CardContent>
        </Card>

        {result && (
          <Card>
            <CardContent className="space-y-4 pt-6">
              <h2 className="text-xl font-semibold">Model output</h2>
              <p className="text-lg font-semibold">
                Predicted class: {result.predicted_severity}
              </p>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-md border p-4">
                  <p className="text-sm text-muted-foreground">
                    Flood probability
                  </p>
                  <p className="text-2xl font-semibold">
                    {(result.flood_probability * 100).toFixed(1)}%
                  </p>
                </div>
                <div className="rounded-md border p-4">
                  <p className="text-sm text-muted-foreground">
                    Severe Flood probability
                  </p>
                  <p className="text-2xl font-semibold">
                    {(result.severe_flood_probability * 100).toFixed(1)}%
                  </p>
                </div>
              </div>

              <p className="text-sm text-muted-foreground">
                Threshold: {result.threshold} · Model status:{" "}
                {result.model_status}
              </p>
              <p className="text-sm">{result.scope}</p>
              <p className="text-sm font-medium">
                Operational use: {result.operational_use ? "Yes" : "No"}
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </AppShell>
  );
}
