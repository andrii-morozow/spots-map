import type { MapOptions } from "maplibre-gl";

export const MAP_OPTIONS = {
  center: [30.5234, 50.4501],
  zoom: 11,
  style: "https://tiles.openfreemap.org/styles/dark",
  transformStyle: (_, style) => {
    // OpenFreeMap Dark omits this pattern from its sprite. Use the layer's fill color.
    for (const layer of style.layers) {
      if (
        layer.type === "fill" &&
        layer.paint?.["fill-pattern"] === "wood-pattern"
      ) {
        delete layer.paint["fill-pattern"];
      }
    }
    return style;
  },
} satisfies Omit<MapOptions, "container">;
