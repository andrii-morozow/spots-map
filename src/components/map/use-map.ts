import type { Map as MapLibreMap } from "maplibre-gl";
import { useCallback } from "react";
import { MAP_OPTIONS } from "./map.config";

type MapCallbacks = {
  onCreate: (map: MapLibreMap) => () => void;
  onError: () => void;
};

export function useMap({ onCreate, onError }: MapCallbacks) {
  return useCallback(
    (container: HTMLDivElement) => {
      let disposed = false;
      let map: MapLibreMap | undefined;
      let unsubscribe: (() => void) | undefined;

      async function initialize() {
        const { Map, NavigationControl, setWorkerUrl } =
          await import("maplibre-gl");
        if (disposed) return;

        // MapLibre worker URL for Next.js bundling
        setWorkerUrl(
          new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url)
            .href,
        );
        map = new Map({ container, ...MAP_OPTIONS });
        map.addControl(new NavigationControl(), "top-right");
        unsubscribe = onCreate(map);
      }

      initialize().catch(() => {
        if (!disposed) onError();
      });

      return () => {
        disposed = true;
        unsubscribe?.();
        map?.remove();
      };
    },
    [onCreate, onError],
  );
}
