import type {
  GeoJSONSource,
  GeoJSONSourceSpecification,
  Map as MapLibreMap,
} from "maplibre-gl";
import { use, useEffect } from "react";
import { SpotHoverContext } from "@/contexts/spot-hover";
import { SpotSelectionContext } from "@/contexts/spot-selection";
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

function useMarkerState(
  map: MapLibreMap | undefined,
  id: string | null | undefined,
  key: "hover" | "selected",
) {
  useEffect(() => {
    if (!map || !id) return;
    const marker = { source: markerId, id };
    map.setFeatureState(marker, { [key]: true });
    return () => {
      if (map.getSource(markerId)) map.removeFeatureState(marker, key);
    };
  }, [map, id, key]);
}

export function useSpotMarkers(
  map: MapLibreMap | undefined,
  spots?: readonly SpotPoint[],
) {
  const { highlightedId, onHover } = use(SpotHoverContext) ?? {};
  const selectedId = use(SpotSelectionContext)?.selection?.id;
  const hasSpots = Boolean(spots?.length);

  useEffect(() => {
    if (!map) return;

    const source = map.getSource<GeoJSONSource>(markerId);
    if (!source && !spots?.length) return;

    const data = toGeoJSON(spots ?? []);
    if (source) {
      void source.setData(data);
      return;
    }

    map.addSource(markerId, { type: "geojson", promoteId: "id", data });
    map.addLayer({
      id: markerId,
      type: "circle",
      source: markerId,
      paint: {
        "circle-radius": [
          "case",
          ["boolean", ["feature-state", "selected"], false],
          10,
          ["boolean", ["feature-state", "hover"], false],
          10,
          6,
        ],
        "circle-color": [
          "case",
          ["boolean", ["feature-state", "selected"], false],
          "#ffffff",
          ["boolean", ["feature-state", "hover"], false],
          "#a78bfa",
          "#7c3aed",
        ],
        "circle-stroke-color": [
          "case",
          ["boolean", ["feature-state", "selected"], false],
          "#8b5cf6",
          "#ffffff",
        ],
        "circle-stroke-width": [
          "case",
          ["boolean", ["feature-state", "selected"], false],
          4,
          2,
        ],
      },
    });
  }, [map, spots]);

  useEffect(() => {
    if (!map || !hasSpots || !onHover) return;
    const move = map.on("mousemove", markerId, ({ features }) => {
      const id = features?.[0]?.properties.id;
      onHover(typeof id === "string" ? id : null);
    });
    const leave = map.on("mouseleave", markerId, () => onHover(null));
    return () => {
      move.unsubscribe();
      leave.unsubscribe();
    };
  }, [map, hasSpots, onHover]);

  useMarkerState(map, highlightedId, "hover");
  useMarkerState(map, selectedId, "selected");
}
