import type { LngLat, Map as MapLibreMap, Marker } from "maplibre-gl";
import { useEffect, useLayoutEffect, useRef } from "react";
import type { SpotLocationPicker } from "@/features/explorer/spot-location-picker";
import type { SpotCoordinates } from "@/features/spots/spot.types";
import { MAP_OPTIONS } from "./map.config";

export function useSpotLocationPicker(
  map: MapLibreMap | undefined,
  picker?: SpotLocationPicker | null,
) {
  const enabled = Boolean(picker);
  const latitude = picker?.value.latitude ?? null;
  const longitude = picker?.value.longitude ?? null;
  const complete = latitude !== null && longitude !== null;
  const latest = useRef(picker);
  const marker = useRef<Marker | null>(null);
  const picked = useRef<SpotCoordinates | null>(null);

  function pick(point: LngLat) {
    const current = latest.current;
    if (!current) return;
    const { lat, lng } = point.wrap();
    const next = {
      latitude: Number(lat.toFixed(6)),
      longitude: Number(lng.toFixed(6)),
    };
    picked.current =
      next.latitude === current.value.latitude &&
      next.longitude === current.value.longitude
        ? null
        : next;
    current.onChange(next);
  }

  useLayoutEffect(() => {
    latest.current = picker;
  }, [picker]);

  useEffect(() => {
    if (!map || !enabled) return;
    const value = latest.current?.value;
    if (value?.latitude == null || value.longitude == null) {
      map.jumpTo({ center: MAP_OPTIONS.center, zoom: MAP_OPTIONS.zoom });
    }
    const click = map.on("click", ({ lngLat }) => pick(lngLat));
    return () => {
      click.unsubscribe();
      picked.current = null;
    };
  }, [map, enabled]);

  useEffect(() => {
    if (!map || !complete) return;
    let disposed = false;
    let detach: (() => void) | undefined;

    void import("maplibre-gl").then(({ Marker }) => {
      const value = latest.current?.value;
      if (disposed || value?.latitude == null || value.longitude == null)
        return;
      const pin = new Marker({ draggable: true, color: "#7c3aed" });
      pin.setLngLat([value.longitude, value.latitude]);
      pin.addTo(map);
      marker.current = pin;
      const drag = pin.on("dragend", () => pick(pin.getLngLat()));
      detach = () => {
        drag.unsubscribe();
        pin.remove();
        marker.current = null;
      };
    });

    return () => {
      disposed = true;
      detach?.();
    };
  }, [map, complete]);

  useEffect(() => {
    if (!map || latitude === null || longitude === null) return;
    marker.current?.setLngLat([longitude, latitude]);
    // Recenter for saved or typed locations, keeping the camera still during picks.
    const last = picked.current;
    picked.current = null;
    if (last?.latitude !== latitude || last.longitude !== longitude) {
      map.setCenter([longitude, latitude]);
    }
  }, [map, latitude, longitude]);
}
