import { use, useCallback, useEffect, useRef } from "react";
import { SpotInteractionsContext } from "@/features/explorer/spot-interactions";

export function useSpotListSelection() {
  const { selection, selectSpot } = use(SpotInteractionsContext) ?? {};
  const selectedRow = useRef<HTMLLIElement>(null);
  const selectCard = useCallback(
    (id: string) => selectSpot?.({ id, source: "card" }),
    [selectSpot],
  );

  // Repeated marker clicks should reveal the row again, even for the same ID.
  useEffect(() => {
    if (selection?.source === "marker") {
      selectedRow.current?.scrollIntoView({
        block: "center",
        inline: "nearest",
      });
    }
  }, [selection]);

  return {
    selectedId: selection?.id,
    selectedRow,
    selectCard: selectSpot ? selectCard : undefined,
  };
}
