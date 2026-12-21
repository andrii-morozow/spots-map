"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import { Card, CardContent } from "@/components/ui/card";
import type { AdminLocationPickerProps } from "@/features/explorer/admin-location";
import type { ViewportListener } from "@/features/explorer/viewport.types";
import type { PopupSpot } from "@/features/spots/spot.types";
import { SpotPopup } from "./SpotPopup";
import { useMap } from "./use-map";
import { useMapStatus } from "./use-map-status";
import { useMapViewport } from "./use-map-viewport";
import { useSpotMarkers } from "./use-spot-markers";
import { useSpotPopup } from "./use-spot-popup";

type SpotsMapProps = {
  mode?: "public" | "admin";
  spots?: readonly PopupSpot[];
  locationPicker?: AdminLocationPickerProps | null;
  onViewportChange?: ViewportListener;
};

export function SpotsMap({
  mode = "public",
  spots,
  onViewportChange,
}: SpotsMapProps) {
  const { state, onCreate, onError } = useMapStatus();
  const mapRef = useMap({ onCreate, onError });
  useMapViewport(state, onViewportChange);
  useSpotMarkers(state.map, spots);
  const popup = useSpotPopup(state.map, spots);

  return (
    <section
      aria-label="Map"
      className="grid min-h-0 min-w-0 grid-cols-1 grid-rows-1 bg-muted"
    >
      <div
        ref={mapRef}
        className="col-start-1 row-start-1 min-h-0 min-w-0 text-black"
      />
      {popup && <SpotPopup {...popup} mode={mode} />}
      {state.status !== "ready" && (
        <Card
          size="sm"
          className="pointer-events-none z-10 col-start-1 row-start-1 place-self-center text-center"
        >
          <CardContent aria-live="polite">
            {state.status === "loading"
              ? "Loading map…"
              : "The map could not be loaded."}
          </CardContent>
        </Card>
      )}
    </section>
  );
}
