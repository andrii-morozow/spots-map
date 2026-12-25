import { useCallback, useEffect, useRef, useState } from "react";
import {
  adminSpotListQuerySchema,
  publicSpotListQuerySchema,
  type AdminSpotListQuery,
} from "@/features/spots/spot-list.schemas";
import type { SpotMarkerByMode } from "@/features/spots/spot.types";
import type { ViewportBounds, ViewportEvent } from "./viewport.types";

const sources = {
  public: { path: "/api/spots/", schema: publicSpotListQuerySchema },
  admin: { path: "/api/admin/spots/", schema: adminSpotListQuerySchema },
};

type ViewportFilters = Omit<AdminSpotListQuery, "bbox">;

function serializeFilters(
  mode: keyof SpotMarkerByMode,
  filters?: ViewportFilters,
) {
  if (!filters) return "";
  const { sport, type, difficulty, status } = filters;
  const city = filters.city?.trim();
  const params = new URLSearchParams();
  if (sport) params.set("sport", sport);
  if (type) params.set("type", type);
  if (difficulty !== undefined) params.set("difficulty", String(difficulty));
  if (city) params.set("city", city);
  if (mode === "admin" && status) params.set("status", status);
  return params.toString();
}

type ViewportRequest = {
  url: string;
  controller: AbortController;
  state: "pending" | "loaded" | "failed";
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
  url: string,
  signal: AbortSignal,
): Promise<Results<Mode>> {
  const response = await fetch(url, { signal });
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
  filters?: ViewportFilters,
) {
  const query = serializeFilters(mode, filters);
  const latestRequest = useRef<ViewportRequest | null>(null);
  const latestBounds = useRef<ViewportBounds | null>(null);
  const [resultsMode, setResultsMode] = useState(mode);
  const [results, setResults] = useState<Results<Mode>>({
    state: "loading",
    spots: [],
  });

  if (mode !== resultsMode) {
    setResultsMode(mode);
    setResults({ state: "loading", spots: [] });
  }

  const cancel = useCallback(() => {
    latestRequest.current?.controller.abort();
    latestRequest.current = null;
  }, []);

  useEffect(() => cancel, [cancel, mode]);

  const load = useCallback(
    async (url: string) => {
      cancel();
      const controller = new AbortController();
      const request: ViewportRequest = { url, controller, state: "pending" };
      latestRequest.current = request;
      setResults((previous) => {
        if (previous.state === "loading" || previous.state === "refreshing") {
          return previous;
        }
        if (previous.state === "error" || previous.emptyMessage) {
          return { state: "loading", spots: [] };
        }
        return { ...previous, state: "refreshing" };
      });
      try {
        const next = await fetchSpots<Mode>(url, controller.signal);
        if (controller.signal.aborted) return;
        request.state = "loaded";
        setResults(next);
      } catch {
        if (controller.signal.aborted) return;
        request.state = "failed";
        setResults({
          state: "error",
          spots: [],
          errorMessage: "Spots could not be loaded. Move the map to try again.",
        });
      }
    },
    [cancel],
  );

  const onViewportChange = useCallback(
    (event: ViewportEvent) => {
      latestBounds.current = event.type === "bounds" ? event.bounds : null;
      if (event.type === "moving") {
        if (latestRequest.current?.state === "pending") cancel();
        return;
      }
      if (event.type === "error") {
        cancel();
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
        cancel();
        setResults({
          state: "empty",
          spots: [],
          emptyMessage: "Zoom in or move the map to see spots.",
        });
        return;
      }

      const url = `${sources[mode].path}?bbox=${bbox}${query ? `&${query}` : ""}`;
      const latest = latestRequest.current;
      if (latest?.url === url && latest.state !== "failed") return;
      return load(url);
    },
    [cancel, load, mode, query],
  );

  useEffect(() => {
    const bounds = latestBounds.current;
    if (bounds) void onViewportChange({ type: "bounds", bounds });
  }, [onViewportChange]);

  const refresh = useCallback(() => {
    // During movement, invalidate the result and wait for settled bounds.
    if (!latestBounds.current) cancel();
    else if (latestRequest.current) void load(latestRequest.current.url);
  }, [cancel, load]);

  return { results, onViewportChange, refresh };
}
