import type { ReactNode } from "react";
import type { ExplorerSpot } from "./SpotsExplorer";

type Props = {
  spot: ExplorerSpot;
  title?: ReactNode;
  trailing?: ReactNode;
};

const labels = (values: string[]) =>
  values.length
    ? values.map((value) => value.replaceAll("_", " ")).join(", ")
    : "—";

export function SpotCard({ spot, title, trailing }: Props) {
  return (
    <article className="space-y-2">
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-lg leading-tight font-semibold">
          {title ?? spot.title}
        </h2>
        {trailing}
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
