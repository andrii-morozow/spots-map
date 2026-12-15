import type { ReactNode } from "react";
import type { ExplorerSpot } from "./SpotsExplorer";
import { SpotsSidebar } from "./SpotsSidebar";
import { SpotsList } from "./spots-list/SpotsList";

type Props = {
  spots: ExplorerSpot[];
  state?: "ready" | "loading" | "error" | "empty";
  errorMessage?: string;
  emptyMessage?: string;
  truncated?: boolean;
  headerAction?: ReactNode;
};

export function PublicSpotsSidebar({
  spots,
  state = spots.length ? "ready" : "empty",
  errorMessage,
  emptyMessage,
  truncated,
  headerAction,
}: Props) {
  return (
    <SpotsSidebar
      eyebrow="Explore"
      title="Spots"
      state={state}
      headerAction={headerAction}
      emptyMessage={emptyMessage}
      errorMessage={errorMessage}
    >
      {truncated && (
        <p role="status" className="border-b p-4 text-sm text-muted-foreground">
          Showing the first {spots.length} spots. Zoom in to see more.
        </p>
      )}
      <SpotsList mode="public" spots={spots} />
    </SpotsSidebar>
  );
}
