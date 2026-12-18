import { useState, type ReactNode } from "react";
import type { SpotStatus, SportType, SpotType } from "@/constants/spot";
import { SpotsMap, type SpotsMapProps } from "@/components/map/SpotsMap";
import { SpotHoverContext } from "@/contexts/spot-hover";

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
  const { spots } = mapProps;
  if (hoveredId && !spots?.some((spot) => spot.id === hoveredId)) {
    setHoveredId(null);
  }
  if (focusedId && !spots?.some((spot) => spot.id === focusedId)) {
    setFocusedId(null);
  }

  return (
    <main className="grid h-dvh min-h-0 grid-cols-1 grid-rows-[minmax(0,60fr)_minmax(10rem,40fr)] overflow-hidden bg-background text-foreground md:grid-cols-[minmax(20rem,36%)_1fr] md:grid-rows-1">
      <SpotHoverContext
        value={{
          highlightedId: hoveredId ?? focusedId,
          onHover: setHoveredId,
          onFocus: setFocusedId,
        }}
      >
        {sidebar}
        <SpotsMap {...mapProps} />
      </SpotHoverContext>
    </main>
  );
}
