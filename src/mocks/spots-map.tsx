import { useEffect } from "react";
import type { ViewportListener } from "@/components/map/use-map-viewport";

export function SpotsMap({
  onViewportChange,
}: {
  onViewportChange?: ViewportListener;
}) {
  useEffect(() => {
    const controller = new AbortController();
    onViewportChange?.({
      north: 51,
      south: 50,
      east: 31,
      west: 30,
      signal: controller.signal,
    });
    return () => controller.abort();
  }, [onViewportChange]);
  return <section aria-label="Map" />;
}
