import Link from "next/link";
import type { ExplorerSpot } from "./SpotsExplorer";
import { SpotCard } from "./SpotCard";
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
      <SpotsList>
        {spots.map((spot) => (
          <li key={spot.id} className="p-4">
            <SpotCard
              spot={spot}
              title={
                <Link
                  href={`/spots/${spot.slug}`}
                  className="rounded-sm hover:underline focus-visible:outline-2 focus-visible:outline-offset-2"
                >
                  {spot.title}
                </Link>
              }
            />
          </li>
        ))}
      </SpotsList>
    </SpotsSidebar>
  );
}
