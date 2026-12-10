import type { ExplorerSpot } from "./SpotsExplorer";
import { SpotsSidebar } from "./SpotsSidebar";
import { SpotsList } from "./spots-list/SpotsList";

type Props = {
  spots: ExplorerSpot[];
  state?: "ready" | "loading" | "error" | "empty";
  errorMessage?: string;
};

export function PublicSpotsSidebar({
  spots,
  state = spots.length ? "ready" : "empty",
  errorMessage,
}: Props) {
  return (
    <SpotsSidebar
      eyebrow="Explore"
      title="Spots"
      state={state}
      emptyMessage="No spots found."
      errorMessage={errorMessage}
    >
      <SpotsList mode="public" spots={spots} />
    </SpotsSidebar>
  );
}
