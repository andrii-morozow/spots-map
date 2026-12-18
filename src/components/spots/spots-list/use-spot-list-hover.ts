import { use, useEffect } from "react";
import { SpotHoverContext } from "@/contexts/spot-hover";

export function useSpotListHover() {
  const { highlightedId, onHover, onFocus } = use(SpotHoverContext) ?? {};

  // The admin wizard replaces the list without unmounting the map.
  useEffect(() => {
    return () => {
      onHover?.(null);
      onFocus?.(null);
    };
  }, [onHover, onFocus]);

  return { highlightedId, onHover, onFocus };
}
