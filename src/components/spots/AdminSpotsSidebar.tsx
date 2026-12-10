import type { AdminExplorerSpot } from "./SpotsExplorer";
import { AdminSpotActions } from "./AdminSpotActions";
import { SpotsSidebar } from "./SpotsSidebar";
import { SpotsList } from "./spots-list/SpotsList";

type Props = {
  spots: AdminExplorerSpot[];
  state?: "ready" | "loading" | "error" | "empty";
  errorMessage?: string;
};

export function AdminSpotsSidebar({
  spots,
  state = spots.length ? "ready" : "empty",
  errorMessage,
}: Props) {
  return (
    <SpotsSidebar
      eyebrow="Spots management"
      title="All spots"
      headerAction={<AdminSpotActions kind="create" />}
      state={state}
      emptyMessage="No spots yet. Create a spot to get started."
      errorMessage={errorMessage}
    >
      <SpotsList mode="admin" spots={spots} />
    </SpotsSidebar>
  );
}
