import { useEffect } from "react";
import type { ViewportListener } from "@/features/explorer/viewport.types";

export function SpotsMap({
  onViewportChange,
}: {
  onViewportChange?: ViewportListener;
}) {
  useEffect(() => {
    onViewportChange?.({
      type: "bounds",
      bounds: { north: 51, south: 50, east: 31, west: 30 },
    });
  }, [onViewportChange]);
  return <section aria-label="Map" />;
}
