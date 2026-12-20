import type { ComponentProps, ReactNode } from "react";
import { SpotsMap } from "@/components/map/SpotsMap";
import { SpotInteractionsProvider } from "@/features/explorer/spot-interactions";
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
  return (
    <SpotInteractionsProvider spots={mapProps.spots}>
      <ExplorerLayout
        sidebar={sidebar}
        map={<SpotsMap {...mapProps} />}
        formPath={formPath}
      />
    </SpotInteractionsProvider>
  );
}
