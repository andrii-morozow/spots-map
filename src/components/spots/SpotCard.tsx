import { Image02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import Link from "next/link";
import { isSpotPreview } from "@/features/spots/spot-preview";
import type {
  AdminSpotSummary,
  PublicSpotSummary,
} from "@/features/spots/spot.types";

type Props =
  | {
      mode: "public";
      spot: PublicSpotSummary;
    }
  | {
      mode: "admin";
      spot: AdminSpotSummary;
    };

const labels = (values: string[]) =>
  values.length
    ? values.map((value) => value.replaceAll("_", " ")).join(", ")
    : "—";

export function SpotCard({
  mode,
  spot,
  onSelectSpot,
}: Props & { onSelectSpot?: (id: string) => void }) {
  return (
    <article className="relative grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 wrap-anywhere">
      <div
        aria-hidden="true"
        className="grid h-16 w-20 place-items-center rounded-lg bg-muted text-muted-foreground"
      >
        <HugeiconsIcon icon={Image02Icon} size={24} />
      </div>
      <div className="space-y-1">
        <h2 className="text-lg leading-tight font-semibold">
          {mode === "admin" && onSelectSpot ? (
            <button
              type="button"
              className="cursor-pointer text-left after:absolute after:inset-0 after:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2"
              onClick={() => onSelectSpot(spot.id)}
            >
              {spot.title}
            </button>
          ) : mode === "public" && !isSpotPreview() ? (
            <Link
              href={`/spots/${spot.slug}`}
              prefetch={false}
              className="rounded-sm hover:underline focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              {spot.title}
            </Link>
          ) : (
            spot.title
          )}
        </h2>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <p className="text-sm text-muted-foreground">
            {spot.city || "City not set"}
          </p>
          {mode === "admin" && (
            <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium capitalize">
              {spot.status}
            </span>
          )}
        </div>
      </div>
      <dl className="col-span-full grid grid-cols-subgrid gap-y-1 text-sm">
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
