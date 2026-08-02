import { useState, useEffect, useCallback } from "react";
import type { TimerSeries, SeriesPayload } from "@timer/shared";

export function useSeries() {
  const [seriesList, setSeriesList] = useState<TimerSeries[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    const res = await fetch("/api/series");
    const data = await res.json();
    setSeriesList(data);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const getSeries = useCallback(async (id: number): Promise<TimerSeries> => {
    const res = await fetch(`/api/series/${id}`);
    return res.json();
  }, []);

  const createSeries = useCallback(async (payload: SeriesPayload): Promise<TimerSeries> => {
    const res = await fetch("/api/series", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const created = await res.json();
    await fetchAll();
    return created;
  }, [fetchAll]);

  const updateSeries = useCallback(async (id: number, payload: SeriesPayload): Promise<TimerSeries> => {
    const res = await fetch(`/api/series/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const updated = await res.json();
    await fetchAll();
    return updated;
  }, [fetchAll]);

  const deleteSeries = useCallback(async (id: number): Promise<void> => {
    await fetch(`/api/series/${id}`, { method: "DELETE" });
    await fetchAll();
  }, [fetchAll]);

  return { seriesList, loading, fetchAll, getSeries, createSeries, updateSeries, deleteSeries };
}
