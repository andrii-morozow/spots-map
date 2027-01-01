import { memo } from "react";
import { Image02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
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

const photoPlaceholder = (
  <HugeiconsIcon icon={Image02Icon} size={24} aria-hidden="true" />
);

const labels = (values: string[]) =>
  values.length
    ? values.map((value) => value.replaceAll("_", " ")).join(", ")
    : "—";

export const SpotCard = memo(function SpotCard({
  mode,
  spot,
  onSelectSpot,
}: Props & { onSelectSpot?: (id: string) => void }) {
  return (
    <article className="relative grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 wrap-anywhere">
      <div className="grid h-16 w-20 place-items-center rounded-lg bg-muted text-muted-foreground">
        {photoPlaceholder}
        {mode === "admin" && onSelectSpot && (
          <button
            type="button"
            aria-label={`Select ${spot.title} on map`}
            className="absolute inset-0 cursor-pointer rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2"
            onClick={() => onSelectSpot(spot.id)}
          />
        )}
      </div>
      <div className="space-y-1">
        <h2 className="text-lg leading-tight font-semibold">
          {mode === "public" || spot.status === "published" ? (
            <a
              href={`/spots/${spot.slug}`}
              target="_blank"
              rel="noopener"
              className="relative z-10 rounded-sm underline decoration-muted-foreground/60 underline-offset-4 hover:decoration-current focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              {spot.title}
            </a>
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
});
