import { useMemo, useState, type ComponentProps, type ReactNode } from "react";
import { SpotsMap } from "@/components/map/SpotsMap";
import { SpotHoverContext } from "@/contexts/spot-hover";
import {
  SpotSelectionContext,
  type SpotSelection,
} from "@/contexts/spot-selection";
import { ExplorerLayout } from "./ExplorerLayout";

type SpotsExplorerProps = ComponentProps<typeof SpotsMap> & {
  sidebar: ReactNode;
  formPath?: string;
};

export function SpotsExplorer({
  sidebar,
  formPath,
  ...mapProps
}: SpotsExplorerProps) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const [selection, setSelection] = useState<SpotSelection | null>(null);
  const { spots } = mapProps;
  const spotIds = useMemo(
    () => new Set(spots?.map((spot) => spot.id)),
    [spots],
  );
  if (hoveredId && !spotIds.has(hoveredId)) setHoveredId(null);
  if (focusedId && !spotIds.has(focusedId)) setFocusedId(null);
  if (selection && !spotIds.has(selection.id)) setSelection(null);

  return (
    <SpotHoverContext
      value={{
        highlightedId: hoveredId ?? focusedId,
        onHover: setHoveredId,
        onFocus: setFocusedId,
      }}
    >
      <SpotSelectionContext value={{ selection, selectSpot: setSelection }}>
        <ExplorerLayout
          sidebar={sidebar}
          map={<SpotsMap {...mapProps} />}
          formPath={formPath}
        />
      </SpotSelectionContext>
    </SpotHoverContext>
  );
}
