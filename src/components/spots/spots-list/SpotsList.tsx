import { AdminSpotActions } from "../AdminSpotActions";
import { SpotCard } from "../SpotCard";
import type { AdminExplorerSpot, ExplorerSpot } from "../SpotsExplorer";

type Props =
  | { mode: "public"; spots: ExplorerSpot[] }
  | { mode: "admin"; spots: AdminExplorerSpot[] };

export function SpotsList(props: Props) {
  if (props.mode === "admin") {
    return (
      <ul className="divide-y">
        {props.spots.map((spot) => (
          <li key={spot.id} className="p-4">
            <SpotCard mode="admin" spot={spot} />
            <AdminSpotActions kind="spot" spot={spot} />
          </li>
        ))}
      </ul>
    );
  }

  return (
    <ul className="divide-y">
      {props.spots.map((spot) => (
        <li key={spot.id} className="p-4">
          <SpotCard mode="public" spot={spot} />
        </li>
      ))}
    </ul>
  );
}
