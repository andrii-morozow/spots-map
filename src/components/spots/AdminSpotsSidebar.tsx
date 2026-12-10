import type { AdminExplorerSpot } from "./SpotsExplorer";
import { AdminSpotActions } from "./AdminSpotActions";
import { SpotCard } from "./SpotCard";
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
      <SpotsList>
        {spots.map((spot) => (
          <li key={spot.id} className="p-4">
            <SpotCard
              spot={spot}
              trailing={
                <span className="shrink-0 rounded-full bg-muted px-2.5 py-1 text-xs font-medium capitalize">
                  {spot.status}
                </span>
              }
            />
            <AdminSpotActions kind="spot" spot={spot} />
          </li>
        ))}
      </SpotsList>
    </SpotsSidebar>
  );
}
