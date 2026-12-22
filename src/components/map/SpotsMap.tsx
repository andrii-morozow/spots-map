"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import { Card, CardContent } from "@/components/ui/card";
import type { SpotLocationPicker } from "@/features/explorer/spot-location-picker";
import type { ViewportListener } from "@/features/explorer/viewport.types";
import type { PopupSpot } from "@/features/spots/spot.types";
import { SpotPopup } from "./SpotPopup";
import { useMap } from "./use-map";
import { useMapStatus } from "./use-map-status";
import { useMapViewport } from "./use-map-viewport";
import { useSpotLocationPicker } from "./use-spot-location-picker";
import { useSpotMarkers } from "./use-spot-markers";
import { useSpotPopup } from "./use-spot-popup";

type SpotsMapProps = {
  mode?: "public" | "admin";
  spots?: readonly PopupSpot[];
  locationPicker?: SpotLocationPicker | null;
  onViewportChange?: ViewportListener;
};

export function SpotsMap({
  mode = "public",
  spots,
  locationPicker,
  onViewportChange,
}: SpotsMapProps) {
  const { state, onCreate, onError } = useMapStatus();
  const mapRef = useMap({ onCreate, onError });
  useMapViewport(state, onViewportChange);
  useSpotLocationPicker(state.map, locationPicker);
  useSpotMarkers(state.map, locationPicker ? undefined : spots);
  const popup = useSpotPopup(locationPicker ? undefined : state.map, spots);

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
