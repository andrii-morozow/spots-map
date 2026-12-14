"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import { useMap } from "./use-map";
import { useMapStatus } from "./use-map-status";

export function SpotsMap() {
  const { status, onCreate, onError } = useMapStatus();
  const mapRef = useMap({ onCreate, onError });

  return (
    <section aria-label="Map" className="relative min-h-0 min-w-0 bg-muted">
      <div ref={mapRef} className="size-full text-black" />
      {status !== "ready" && (
        <div className="pointer-events-none absolute inset-0 grid place-items-center">
          <p
            aria-live="polite"
            className="rounded-xl border bg-background/90 px-5 py-4 text-center shadow-sm"
          >
            {status === "loading"
              ? "Loading map…"
              : "The map could not be loaded."}
          </p>
        </div>
      )}
    </section>
  );
}
