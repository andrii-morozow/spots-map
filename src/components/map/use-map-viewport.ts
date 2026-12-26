import type { Map as MapLibreMap } from "maplibre-gl";
import { useEffect } from "react";
import type { ViewportListener } from "@/features/explorer/viewport.types";
import type { MapState } from "./use-map-status";

function watchBounds(map: MapLibreMap, onViewportChange: ViewportListener) {
  const reportMovement = () => onViewportChange({ type: "moving" });
  const reportBounds = () => {
    const bounds = map.getBounds();
    onViewportChange({
      type: "bounds",
      bounds: {
        north: bounds.getNorth(),
        south: bounds.getSouth(),
        east: bounds.getEast(),
        west: bounds.getWest(),
      },
    });
  };

  const start = map.on("movestart", reportMovement);
  const end = map.on("moveend", reportBounds);
  if (map.isMoving()) reportMovement();
  else reportBounds();

  return () => {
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
    if (status === "error") onViewportChange({ type: "error" });
    if (!map) return;
    return watchBounds(map, onViewportChange);
  }, [map, status, onViewportChange]);
}
