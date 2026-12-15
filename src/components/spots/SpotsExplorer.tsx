import type { ReactNode } from "react";
import type { SpotStatus, SportType, SpotType } from "@/constants/spot";
import { SpotsMap, type SpotsMapProps } from "@/components/map/SpotsMap";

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
  return (
    <main className="grid h-dvh min-h-0 grid-cols-1 grid-rows-[minmax(0,60fr)_minmax(10rem,40fr)] overflow-hidden bg-background text-foreground md:grid-cols-[minmax(20rem,36%)_1fr] md:grid-rows-1">
      {sidebar}
      <SpotsMap {...mapProps} />
    </main>
  );
}
