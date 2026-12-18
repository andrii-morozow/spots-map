import type { Map as MapLibreMap, Popup } from "maplibre-gl";
import { use, useEffect, useState } from "react";
import { flushSync } from "react-dom";
import type { ExplorerSpot } from "@/components/spots/SpotsExplorer";
import { SpotSelectionContext } from "@/contexts/spot-selection";
import { markerId, type SpotPoint } from "./use-spot-markers";

export type PopupSpot = SpotPoint &
  Pick<ExplorerSpot, "title" | "slug" | "city" | "difficulty">;

export function useSpotPopup(
  map: MapLibreMap | undefined,
  spots?: readonly PopupSpot[],
) {
  const { selection, selectSpot } = use(SpotSelectionContext) ?? {};
  const [active, setActive] = useState<{
    spot: PopupSpot;
    container: HTMLElement;
    onClose: () => void;
  } | null>(null);

  useEffect(() => {
    if (active && selection && active.spot.id !== selection.id)
      active.onClose();
  }, [active, selection]);

  useEffect(() => {
    if (!map || !spots?.length) return;
    let popup: Popup | undefined;
    let disposed = false;

    const click = map.on("click", markerId, async ({ features }) => {
      const id = features?.[0]?.properties.id;
      const spot = spots.find((item) => item.id === id);
      if (!spot) return;

      const { Popup } = await import("maplibre-gl");
      if (disposed) return;
      popup?.remove();
      const container = document.createElement("div");
      const current = new Popup({
        offset: 14,
        closeButton: false,
        className: "spot-popup",
      });
      // MapLibre measures the rendered content in addTo to choose its anchor.
      flushSync(() => {
        selectSpot?.({ id: spot.id, source: "marker" });
        setActive({ spot, container, onClose: () => current.remove() });
      });
      popup = current
        .setLngLat([spot.longitude, spot.latitude])
        .setDOMContent(container)
        .addTo(map);
      popup.once("close", () => {
        popup = undefined;
        setActive(null);
      });
    });

    return () => {
      disposed = true;
      click.unsubscribe();
      popup?.remove();
    };
  }, [map, spots, selectSpot]);

  return active;
}
