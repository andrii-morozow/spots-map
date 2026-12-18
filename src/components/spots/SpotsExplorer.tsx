import { useMemo, useState, type ReactNode } from "react";
import type { SpotStatus, SportType, SpotType } from "@/constants/spot";
import { SpotsMap, type SpotsMapProps } from "@/components/map/SpotsMap";
import { SpotHoverContext } from "@/contexts/spot-hover";
import {
  SpotSelectionContext,
  type SpotSelection,
} from "@/contexts/spot-selection";

export type ExplorerSpot = {
  id: string;
  title: string;
  slug: string;
  city: string | null;
  difficulty: number | null;
  sportTypes: SportType[];
  spotTypes: SpotType[];
};

export type AdminExplorerSpot = ExplorerSpot & { status: SpotStatus };

type SpotsExplorerProps = SpotsMapProps & {
  sidebar: ReactNode;
};

export function SpotsExplorer({ sidebar, ...mapProps }: SpotsExplorerProps) {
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
    <main className="grid h-dvh min-h-0 grid-cols-1 grid-rows-[minmax(0,60fr)_minmax(10rem,40fr)] overflow-hidden bg-background text-foreground md:grid-cols-[minmax(20rem,36%)_1fr] md:grid-rows-1">
      <SpotHoverContext
        value={{
          highlightedId: hoveredId ?? focusedId,
          onHover: setHoveredId,
          onFocus: setFocusedId,
        }}
      >
        <SpotSelectionContext value={{ selection, selectSpot: setSelection }}>
          {sidebar}
          <SpotsMap {...mapProps} />
        </SpotSelectionContext>
      </SpotHoverContext>
    </main>
  );
}
