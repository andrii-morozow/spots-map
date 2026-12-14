import type { Map as MapLibreMap } from "maplibre-gl";
import { useCallback, useState } from "react";

type MapStatus = "loading" | "ready" | "error";

export function useMapStatus() {
  const [status, setStatus] = useState<MapStatus>("loading");
  const onError = useCallback(() => setStatus("error"), []);

  const onCreate = useCallback(
    (map: MapLibreMap) => {
      setStatus("loading");
      const startupErrors = map.on("error", onError);
      function onLoad() {
        startupErrors.unsubscribe();
        setStatus("ready");
      }
      map.once("load", onLoad);

      return () => {
        startupErrors.unsubscribe();
        map.off("load", onLoad);
      };
    },
    [onError],
  );

  return { status, onCreate, onError };
}
