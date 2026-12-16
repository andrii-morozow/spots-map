import type {
  GeoJSONSource,
  GeoJSONSourceSpecification,
  Map as MapLibreMap,
} from "maplibre-gl";
import { useEffect } from "react";
import type { Spot } from "@/types/spot";

export type SpotPoint = Pick<Spot, "id" | "longitude" | "latitude">;

export const markerId = "spot-markers";

function toGeoJSON(
  spots: readonly SpotPoint[],
): GeoJSONSourceSpecification["data"] {
  return {
    type: "FeatureCollection",
    features: spots.map(({ id, longitude, latitude }) => ({
      type: "Feature",
      geometry: { type: "Point", coordinates: [longitude, latitude] },
      properties: { id },
    })),
  };
}

export function useSpotMarkers(
  map: MapLibreMap | undefined,
  spots?: readonly SpotPoint[],
) {
  useEffect(() => {
    if (!map) return;

    const source = map.getSource<GeoJSONSource>(markerId);
    if (!source && !spots?.length) return;

    const data = toGeoJSON(spots ?? []);
    if (source) {
      void source.setData(data);
      return;
    }

    map.addSource(markerId, { type: "geojson", data });
    map.addLayer({
      id: markerId,
      type: "circle",
      source: markerId,
      paint: {
        "circle-radius": 6,
        "circle-color": "#7c3aed",
        "circle-stroke-color": "#ffffff",
        "circle-stroke-width": 2,
      },
    });
  }, [map, spots]);
}
