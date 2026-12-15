import type { Map as MapLibreMap } from "maplibre-gl";
import { useEffect } from "react";
import type { MapState } from "./use-map-status";

export type Viewport = {
  north: number;
  south: number;
  east: number;
  west: number;
  signal: AbortSignal;
};

export type ViewportListener = (viewport: Viewport | null) => void;

function watchBounds(map: MapLibreMap, onViewportChange: ViewportListener) {
  let current: AbortController | undefined;
  const cancel = () => current?.abort();
  const report = () => {
    cancel();
    current = new AbortController();
    const bounds = map.getBounds();
    onViewportChange({
      north: bounds.getNorth(),
      south: bounds.getSouth(),
      east: bounds.getEast(),
      west: bounds.getWest(),
      signal: current.signal,
    });
  };

  const start = map.on("movestart", cancel);
  const end = map.on("moveend", report);
  if (!map.isMoving()) report();

  return () => {
    cancel();
    start.unsubscribe();
    end.unsubscribe();
  };
}

export function useMapViewport(
  { map, status }: MapState,
  onViewportChange?: ViewportListener,
) {
  useEffect(() => {
    if (!onViewportChange) return;
    if (status === "error") onViewportChange(null);
    if (map) return watchBounds(map, onViewportChange);
  }, [map, status, onViewportChange]);
}
