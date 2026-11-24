import { getApiBase } from "@/lib/api-base";

export interface SeverityPredictionResponse {
  predicted_class: number;
  predicted_severity: string;
  flood_probability: number;
  severe_flood_probability: number;
  threshold: number;
  model_status: string;
  scope: string;
  operational_use: boolean;
}

export async function predictFloodSeverity(
  features: Record<string, unknown>,
  threshold = 0.35
): Promise<SeverityPredictionResponse> {
  const response = await fetch(
    `${getApiBase()}/severity-predictions`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        features,
        threshold,
      }),
    }
  );

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(
      `Prediction failed (${response.status}): ${errorText}`
    );
  }

  return response.json();
}
