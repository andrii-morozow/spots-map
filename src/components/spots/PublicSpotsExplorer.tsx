import type { ExplorerSpot } from "./SpotsExplorer";
import { PublicSpotsSidebar } from "./PublicSpotsSidebar";
import { SpotsExplorer } from "./SpotsExplorer";

export function PublicSpotsExplorer({ spots }: { spots: ExplorerSpot[] }) {
  return <SpotsExplorer sidebar={<PublicSpotsSidebar spots={spots} />} />;
}
