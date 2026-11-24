
import { useCallback, useEffect, useState } from "react";
import {
  fetchEnvironmentalData,
  type EnvironmentalData,
} from "@/lib/environment-api";

export function useEnvironmentalData(districtId: string) {
  const [data, setData] = useState<EnvironmentalData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [requestVersion, setRequestVersion] = useState(0);

  const retry = useCallback(() => {
    setRequestVersion((version) => version + 1);
  }, []);

  useEffect(() => {
    if (!districtId) {
      setData(null);
      setLoading(false);
      setError(null);
      return;
    }

    const controller = new AbortController();
    let active = true;

    setLoading(true);
    setError(null);
    setData(null);

    fetchEnvironmentalData(districtId, controller.signal)
      .then((result) => {
        if (active) setData(result);
      })
      .catch((err: unknown) => {
        if (active && !controller.signal.aborted) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to fetch environmental data.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [districtId, requestVersion]);

  return { data, loading, error, retry };
}
