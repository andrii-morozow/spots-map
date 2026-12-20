import { useCallback, useEffect, useRef, useState } from "react";
import {
  adminSpotListQuerySchema,
  publicSpotListQuerySchema,
} from "@/features/spots/spot-list.schemas";
import type { SpotMarkerByMode } from "@/features/spots/spot.types";
import type { ViewportBounds, ViewportEvent } from "./viewport.types";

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

export type Results<Mode extends keyof SpotMarkerByMode> = {
  spots: SpotMarkerByMode[Mode][];
  state: ViewportState;
  emptyMessage?: string;
  errorMessage?: string;
  truncated?: boolean;
};

async function fetchSpots<Mode extends keyof SpotMarkerByMode>(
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
    data: SpotMarkerByMode[Mode][];
    meta?: { truncated: boolean };
  } = await response.json();
  return {
    state: data.length ? "ready" : "empty",
    spots: data,
    truncated: meta?.truncated ?? false,
  };
}

export function useViewportSpots<Mode extends keyof SpotMarkerByMode>(
  mode: Mode,
) {
  const latestRequest = useRef<{
    bounds: ViewportBounds;
    controller: AbortController;
  } | null>(null);
  const [results, setResults] = useState<Results<Mode>>({
    state: "loading",
    spots: [],
  });

  const cancel = useCallback(() => {
    latestRequest.current?.controller.abort();
    latestRequest.current = null;
  }, []);

  useEffect(() => cancel, [cancel, mode]);

  const onViewportChange = useCallback(
    async (event: ViewportEvent) => {
      cancel();
      if (event.type === "moving") return;
      if (event.type === "error") {
        setResults({
          state: "error",
          spots: [],
          errorMessage: "The map is unavailable. Reload the page to try again.",
        });
        return;
      }

      const { north, south, east, west } = event.bounds;
      const bbox = [north, south, east, west].join(",");
      if (!sources[mode].schema.shape.bbox.safeParse(bbox).success) {
        setResults({
          state: "empty",
          spots: [],
          emptyMessage: "Zoom in or move the map to see spots.",
        });
        return;
      }

      const controller = new AbortController();
      latestRequest.current = { bounds: event.bounds, controller };
      setResults((previous) => {
        if (previous.state === "loading") return previous;
        if (previous.state === "error" || previous.emptyMessage) {
          return { state: "loading", spots: [] };
        }
        return { ...previous, state: "refreshing" };
      });
      try {
        const next = await fetchSpots(mode, bbox, controller.signal);
        if (!controller.signal.aborted) setResults(next);
      } catch {
        if (controller.signal.aborted) return;
        setResults({
          state: "error",
          spots: [],
          errorMessage: "Spots could not be loaded. Move the map to try again.",
        });
      }
    },
    [cancel, mode],
  );

  const refresh = useCallback(() => {
    const bounds = latestRequest.current?.bounds;
    if (bounds) void onViewportChange({ type: "bounds", bounds });
  }, [onViewportChange]);

  return { results, onViewportChange, refresh };
}
