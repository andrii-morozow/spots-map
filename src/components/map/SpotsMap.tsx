"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import { useMap } from "./use-map";
import { useMapStatus } from "./use-map-status";
import { useMapViewport, type ViewportListener } from "./use-map-viewport";
import { useSpotMarkers, type SpotPoint } from "./use-spot-markers";

export type SpotsMapProps = {
  spots?: readonly SpotPoint[];
  onViewportChange?: ViewportListener;
};

export function SpotsMap({ spots, onViewportChange }: SpotsMapProps) {
  const { state, onCreate, onError } = useMapStatus();
  const mapRef = useMap({ onCreate, onError });
  useMapViewport(state, onViewportChange);
  useSpotMarkers(state.map, spots);

  return (
    <section aria-label="Map" className="relative min-h-0 min-w-0 bg-muted">
      <div ref={mapRef} className="size-full text-black" />
      {state.status !== "ready" && (
        <div className="pointer-events-none absolute inset-0 grid place-items-center">
          <p
            aria-live="polite"
            className="rounded-xl border bg-background/90 px-5 py-4 text-center shadow-sm"
          >
            {state.status === "loading"
              ? "Loading map…"
              : "The map could not be loaded."}
          </p>
        </div>
      )}
    </section>
  );
}
