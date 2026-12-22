import {
  ArrowLeft01Icon,
  Image02Icon,
  Location01Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { fields, ratings } from "@/constants/spot-ratings";
import type { PublicSpotDetail } from "@/features/spots/spot.types";

function SpotTags({ label, values }: { label: string; values: string[] }) {
  return (
    <div className="space-y-2">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="flex flex-wrap gap-2">
        {values.length
          ? [...new Set(values)].map((value) => (
              <Badge
                key={value}
                variant="secondary"
                className="h-7 px-3 text-sm capitalize"
              >
                {value === "bmx" ? "BMX" : value.replaceAll("_", " ")}
              </Badge>
            ))
          : "Not listed"}
      </dd>
    </div>
  );
}

export function SpotDetails({ spot }: { spot: PublicSpotDetail }) {
  const location = [spot.address, spot.city, spot.country]
    .filter(Boolean)
    .join(", ");
  const photoCount = spot.images.length;

  return (
    <main className="@container mx-auto max-w-5xl px-5 pt-4 pb-12">
      <Link
        href="/"
        className="inline-flex min-h-11 items-center gap-2 rounded-sm text-sm font-medium text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-foreground"
      >
        <HugeiconsIcon icon={ArrowLeft01Icon} size={18} aria-hidden="true" />
        Back to map
      </Link>
      <article className="mt-5 space-y-8 wrap-anywhere @2xl:mt-8">
        <header className="space-y-3">
          <h1 className="text-3xl font-semibold tracking-tight @2xl:text-5xl">
            {spot.title}
          </h1>
          <div className="flex items-start gap-2 text-muted-foreground">
            <HugeiconsIcon
              icon={Location01Icon}
              size={20}
              className="shrink-0 text-violet-400"
              aria-hidden="true"
            />
            <p className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
              {location && <span>{location}</span>}
              <span className="text-sm tabular-nums">
                {spot.latitude.toFixed(6)}, {spot.longitude.toFixed(6)}
              </span>
            </p>
          </div>
        </header>
        <div className="grid grid-cols-1 gap-8 @2xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] @2xl:gap-12">
          <div className="space-y-6">
            <section
              aria-label="Photos"
              className="flex min-h-36 w-full flex-col items-center justify-center gap-3 rounded-xl border bg-card px-4 text-center text-sm text-muted-foreground @xl:aspect-[5/2]"
            >
              <HugeiconsIcon icon={Image02Icon} size={36} aria-hidden="true" />
              {photoCount === 0
                ? "No photos yet"
                : `${photoCount} ${photoCount === 1 ? "photo" : "photos"} · Preview unavailable`}
            </section>
            {spot.description && (
              <p className="leading-relaxed whitespace-pre-line">
                {spot.description}
              </p>
            )}
            <dl className="flex flex-wrap gap-x-10 gap-y-4">
              <SpotTags label="Sports" values={spot.sportTypes} />
              <SpotTags label="Spot types" values={spot.spotTypes} />
            </dl>
          </div>
          <section aria-labelledby="ratings-heading">
            <h2 id="ratings-heading" className="text-xl font-semibold">
              Ratings
            </h2>
            <dl className="mt-5 space-y-5">
              {fields.map(({ key, label }) => (
                <div
                  key={key}
                  className="grid grid-cols-[1fr_auto] items-center gap-2"
                >
                  <dt>{label}</dt>
                  <dd className="text-sm font-medium tabular-nums">
                    {`${spot[key]} / 5`}
                  </dd>
                  <dd aria-hidden="true" className="col-span-2 flex gap-1">
                    {ratings.map((rating) => (
                      <span
                        key={rating}
                        className={`h-1.5 flex-1 rounded-full ${rating <= spot[key] ? "bg-violet-400" : "bg-muted"}`}
                      />
                    ))}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        </div>
      </article>
    </main>
  );
}
