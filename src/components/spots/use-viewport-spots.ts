import { useCallback, useRef, useState } from "react";
import type {
  Viewport,
  ViewportListener,
} from "@/components/map/use-map-viewport";
import {
  adminSpotListQuerySchema,
  publicSpotListQuerySchema,
} from "@/features/spots/spot-list.schemas";
import type { PublicSpotMarker, Spot } from "@/types/spot";
import type { AdminExplorerSpot } from "./SpotsExplorer";

type SpotByMode = {
  public: PublicSpotMarker;
  admin: AdminExplorerSpot & Pick<Spot, "latitude" | "longitude">;
};

const sources = {
  public: { path: "/api/spots/", schema: publicSpotListQuerySchema },
  admin: { path: "/api/admin/spots/", schema: adminSpotListQuerySchema },
};

export type ViewportState =
  | "loading"
  | "refreshing"
  | "ready"
  | "empty"
  | "error";

export type Results<Mode extends keyof SpotByMode> = {
  spots: SpotByMode[Mode][];
  state: ViewportState;
  emptyMessage?: string;
  errorMessage?: string;
  truncated?: boolean;
};

async function fetchSpots<Mode extends keyof SpotByMode>(
  mode: Mode,
  bbox: string,
  signal: AbortSignal,
): Promise<Results<Mode>> {
  const response = await fetch(`${sources[mode].path}?bbox=${bbox}`, {
    signal,
  });
  if (!response.ok) throw new Error("Could not load spots");
  const {
    data,
    meta,
  }: {
    data: SpotByMode[Mode][];
    meta?: { truncated: boolean };
  } = await response.json();
  return {
    state: data.length ? "ready" : "empty",
    spots: data,
    truncated: meta?.truncated ?? false,
  };
}

export function useViewportSpots<Mode extends keyof SpotByMode>(mode: Mode) {
  const latestViewport = useRef<Viewport | null>(null);
  const [results, setResults] = useState<Results<Mode>>({
    state: "loading",
    spots: [],
  });

  const onViewportChange = useCallback<ViewportListener>(
    async (viewport) => {
      latestViewport.current = viewport;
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
      if (!sources[mode].schema.shape.bbox.safeParse(bbox).success) {
        setResults({
          state: "empty",
          spots: [],
          emptyMessage: "Zoom in or move the map to see spots.",
        });
        return;
      }

      setResults((previous) => {
        if (previous.state === "loading") return previous;
        if (previous.state === "error" || previous.emptyMessage) {
          return { state: "loading", spots: [] };
        }
        return { ...previous, state: "refreshing" };
      });
      try {
        const next = await fetchSpots(mode, bbox, signal);
        if (!signal.aborted && latestViewport.current === viewport)
          setResults(next);
      } catch {
        if (signal.aborted || latestViewport.current !== viewport) return;
        setResults({
          state: "error",
          spots: [],
          errorMessage: "Spots could not be loaded. Move the map to try again.",
        });
      }
    },
    [mode],
  );

  const refresh = useCallback(() => {
    const viewport = latestViewport.current;
    if (viewport && !viewport.signal.aborted) onViewportChange({ ...viewport });
  }, [onViewportChange]);

  return { results, onViewportChange, refresh };
}
