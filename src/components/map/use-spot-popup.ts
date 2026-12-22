import type { Map as MapLibreMap, Popup } from "maplibre-gl";
import { use, useEffect, useLayoutEffect, useState } from "react";
import { SpotInteractionsContext } from "@/features/explorer/spot-interactions";
import type { PopupSpot } from "@/features/spots/spot.types";
import { markerId } from "./use-spot-markers";

export function useSpotPopup(
  map: MapLibreMap | undefined,
  spots?: readonly PopupSpot[],
) {
  const interactions = use(SpotInteractionsContext);
  const selectSpot = interactions?.selectSpot;
  const [open, setOpen] = useState<{
    id: string;
    popup: Popup;
    container: HTMLElement;
  } | null>(null);

  const spot = interactions
    ? interactions.selectedSpot
    : open && spots?.find((item) => item.id === open.id);
  if (open && (!map || open.id !== spot?.id)) setOpen(null);

  useEffect(() => {
    if (!map || !spots?.length) return;
    let disposed = false;

    const click = map.on("click", markerId, async ({ features }) => {
      const id = features?.[0]?.properties.id;
      if (typeof id !== "string" || !spots.some((spot) => spot.id === id))
        return;

      const { Popup } = await import("maplibre-gl");
      if (disposed) return;
      selectSpot?.({ id, source: "marker" });
      setOpen({
        id,
        popup: new Popup({
          offset: 14,
          closeButton: false,
          className: "spot-popup",
        }),
        container: document.createElement("div"),
      });
    });

    return () => {
      disposed = true;
      click.unsubscribe();
    };
  }, [map, spots, selectSpot]);

  const longitude = spot?.longitude;
  const latitude = spot?.latitude;
  useLayoutEffect(() => {
    if (open && longitude !== undefined && latitude !== undefined) {
      open.popup.setLngLat([longitude, latitude]);
    }
  }, [open, longitude, latitude]);

  // MapLibre measures the rendered portal in addTo to choose its anchor.
  useLayoutEffect(() => {
    if (!map || !open) return;
    const { popup, container } = open;
    popup.setDOMContent(container).addTo(map);
    let closed = false;
    popup.once("close", () => {
      closed = true;
      setOpen((current) => (current === open ? null : current));
    });
    return () => {
      if (!closed) popup.remove();
    };
  }, [map, open]);

  return open && spot
    ? { spot, container: open.container, onClose: () => setOpen(null) }
    : null;
}
