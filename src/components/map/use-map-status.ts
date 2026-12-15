import type { Map as MapLibreMap } from "maplibre-gl";
import { useCallback, useState } from "react";

export type MapState =
  | { status: "loading" | "error"; map?: undefined }
  | { status: "ready"; map: MapLibreMap };

export function useMapStatus() {
  const [state, setState] = useState<MapState>({ status: "loading" });
  const onError = useCallback(() => setState({ status: "error" }), []);

  const onCreate = useCallback(
    (map: MapLibreMap) => {
      setState({ status: "loading" });
      const startupErrors = map.on("error", onError);
      function onLoad() {
        startupErrors.unsubscribe();
        setState({ status: "ready", map });
      }
      map.once("load", onLoad);

      return () => {
        startupErrors.unsubscribe();
        map.off("load", onLoad);
      };
    },
    [onError],
  );

  return { state, onCreate, onError };
}
