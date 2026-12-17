import type { ComponentProps, ReactNode } from "react";
import type { ExplorerSpot } from "./SpotsExplorer";
import { SpotsSidebar } from "./SpotsSidebar";
import { SpotsSidebarContent } from "./SpotsSidebarContent";
import { SpotsList } from "./spots-list/SpotsList";

type Props = Omit<
  ComponentProps<typeof SpotsSidebarContent>,
  "children" | "count"
> & {
  spots: ExplorerSpot[];
  headerAction?: ReactNode;
};

export function PublicSpotsSidebar({ spots, headerAction, ...results }: Props) {
  return (
    <SpotsSidebar eyebrow="Explore" title="Spots" headerAction={headerAction}>
      <SpotsSidebarContent count={spots.length} {...results}>
        <SpotsList mode="public" spots={spots} />
      </SpotsSidebarContent>
    </SpotsSidebar>
  );
}
