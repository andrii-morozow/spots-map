import { useCallback, useState } from "react";
import type { ViewportListener } from "@/components/map/use-map-viewport";
import { publicSpotListQuerySchema } from "@/features/spots/spot-list.schemas";
import type { PublicSpotMarker } from "@/types/spot";

type Results = {
  spots: PublicSpotMarker[];
  state: "loading" | "ready" | "empty" | "error";
  emptyMessage?: string;
  errorMessage?: string;
  truncated?: boolean;
};

async function fetchPublicSpots(
  bbox: string,
  signal: AbortSignal,
): Promise<Results> {
  const response = await fetch(`/api/spots/?bbox=${bbox}`, { signal });
  if (!response.ok) throw new Error("Could not load spots");
  const { data, meta } = await response.json();
  return {
    state: data.length ? "ready" : "empty",
    spots: data,
    truncated: meta.truncated,
  };
}

export function useViewportSpots() {
  const [results, setResults] = useState<Results>({
    state: "loading",
    spots: [],
  });

  const onViewportChange = useCallback<ViewportListener>(async (viewport) => {
    if (!viewport) {
      setResults({
        state: "error",
        spots: [],
        errorMessage: "The map is unavailable. Reload the page to try again.",
      });
      return;
    }

    const { north, south, east, west, signal } = viewport;
    const bbox = [north, south, east, west].join(",");
    if (!publicSpotListQuerySchema.shape.bbox.safeParse(bbox).success) {
      setResults({
        state: "empty",
        spots: [],
        emptyMessage: "Zoom in or move the map to see spots.",
      });
      return;
    }

    setResults({ state: "loading", spots: [] });
    try {
      const next = await fetchPublicSpots(bbox, signal);
      if (!signal.aborted) setResults(next);
    } catch {
      if (signal.aborted) return;
      setResults({
        state: "error",
        spots: [],
        errorMessage: "Spots could not be loaded. Move the map to try again.",
      });
    }
  }, []);

  return { results, onViewportChange };
}
