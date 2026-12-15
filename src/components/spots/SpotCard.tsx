import Link from "next/link";
import { isSpotPreview } from "@/features/spots/spot-preview";
import type { AdminExplorerSpot, ExplorerSpot } from "./SpotsExplorer";

type Props =
  | {
      mode: "public";
      spot: ExplorerSpot;
    }
  | {
      mode: "admin";
      spot: AdminExplorerSpot;
    };

const labels = (values: string[]) =>
  values.length
    ? values.map((value) => value.replaceAll("_", " ")).join(", ")
    : "—";

export function SpotCard({ mode, spot }: Props) {
  return (
    <article className="space-y-2">
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-lg leading-tight font-semibold">
          {mode === "public" && !isSpotPreview() ? (
            <Link
              href={`/spots/${spot.slug}`}
              className="rounded-sm hover:underline focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              {spot.title}
            </Link>
          ) : (
            spot.title
          )}
        </h2>
        {mode === "admin" && (
          <span className="shrink-0 rounded-full bg-muted px-2.5 py-1 text-xs font-medium capitalize">
            {spot.status}
          </span>
        )}
      </div>
      <p className="text-sm text-muted-foreground">
        {spot.city || "City not set"}
      </p>
      <dl className="grid grid-cols-[auto_1fr] gap-x-2 gap-y-1 text-sm">
        <dt className="text-muted-foreground">Difficulty</dt>
        <dd>
          {spot.difficulty == null ? "Not rated" : `${spot.difficulty} / 5`}
        </dd>
        <dt className="text-muted-foreground">Sports</dt>
        <dd className="capitalize">{labels(spot.sportTypes)}</dd>
        <dt className="text-muted-foreground">Spot types</dt>
        <dd className="capitalize">{labels(spot.spotTypes)}</dd>
      </dl>
    </article>
  );
}
