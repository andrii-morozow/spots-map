"use client";

import type { Map as MapLibreMap, MapOptions } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useRef, useState } from "react";

const DEFAULT_VIEWPORT = {
  center: [30.5234, 50.4501],
  zoom: 11,
} satisfies Pick<MapOptions, "center" | "zoom">;

const STYLE_URL = "https://tiles.openfreemap.org/styles/dark";

export function SpotsMap() {
  const container = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );

  useEffect(() => {
    let disposed = false;
    let map: MapLibreMap | undefined;

    function onError() {
      if (!disposed) setStatus("error");
    }

    async function initialize() {
      const { Map, NavigationControl, setWorkerUrl } =
        await import("maplibre-gl");
      if (disposed || !container.current) return;

      // MapLibre worker URL for Next.js bundling
      setWorkerUrl(
        new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url)
          .href,
      );
      map = new Map({
        container: container.current,
        style: STYLE_URL,
        ...DEFAULT_VIEWPORT,
        transformStyle: (_, style) => {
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
      });
      map.addControl(new NavigationControl(), "top-right");

      const startupErrors = map.on("error", onError);
      map.once("load", () => {
        startupErrors.unsubscribe();
        setStatus("ready");
      });
    }

    initialize().catch(onError);

    return () => {
      disposed = true;
      map?.remove();
    };
  }, []);

  return (
    <section aria-label="Map" className="relative min-h-0 min-w-0 bg-muted">
      <div ref={container} className="size-full text-black" />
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
