import { use, useEffect } from "react";
import { SpotInteractionsContext } from "@/features/explorer/spot-interactions";

export function useSpotListHover() {
  const { highlightedId, onHover, onFocus } =
    use(SpotInteractionsContext) ?? {};

  // The admin wizard replaces the list without unmounting the map.
  useEffect(() => {
    return () => {
      onHover?.(null);
      onFocus?.(null);
    };
  }, [onHover, onFocus]);

  return { highlightedId, onHover, onFocus };
}
