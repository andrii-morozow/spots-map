import "server-only";

import { and, arrayContains, between, eq, inArray } from "drizzle-orm";
import { listSampleSpots } from "@/mocks/skate-spots";
import { getDb } from "@/server/db";
import { spotImages, spots, type Spot } from "@/server/db/schema";
import { markerLimit, viewportResult } from "./server/spot-viewport";
import type { PublicSpotListQuery } from "./spot-list.schemas";
import { isSpotPreview } from "./spot-preview";
import type {
  PublicSpot,
  PublicSpotDetail,
  PublicSpotMarker,
} from "./spot.types";

// Only publish spot content. New database columns must stay private by default.
function toPublicSpot(spot: Pick<Spot, keyof PublicSpot>): PublicSpot {
  return {
    id: spot.id,
    title: spot.title,
    slug: spot.slug,
    description: spot.description,
    latitude: spot.latitude,
    longitude: spot.longitude,
    address: spot.address,
    city: spot.city,
    country: spot.country,
    sportTypes: spot.sportTypes,
    spotTypes: spot.spotTypes,
    difficulty: spot.difficulty!,
    access: spot.access!,
    runup: spot.runup!,
    landing: spot.landing!,
  };
}

export async function listPublicSpots({
  bbox,
  sport,
  type,
  difficulty,
  city,
}: PublicSpotListQuery) {
  const rows = await getDb()
    .select()
    .from(spots)
    .where(
      and(
        eq(spots.status, "published"),
        between(spots.latitude, bbox.south, bbox.north),
        between(spots.longitude, bbox.west, bbox.east),
        sport ? arrayContains(spots.sportTypes, [sport]) : undefined,
        type ? arrayContains(spots.spotTypes, [type]) : undefined,
        difficulty === undefined ? undefined : eq(spots.difficulty, difficulty),
        city ? eq(spots.city, city) : undefined,
      ),
    )
    .orderBy(spots.id)
    .limit(markerLimit);

  const data: PublicSpotMarker[] = rows.map((row) => ({
    ...toPublicSpot(row),
    thumbnailUrl: null,
  }));

  return viewportResult(data);
}

export async function getPublicSpotBySlug(
  slug: string,
): Promise<PublicSpotDetail | null> {
  if (isSpotPreview()) {
    const sample = listSampleSpots({ status: "published" }).find(
      (spot) => spot.slug === slug,
    );
    return sample ? { ...toPublicSpot(sample), images: [] } : null;
  }

  const rows = await getDb()
    .select({
      spot: {
        id: spots.id,
        title: spots.title,
        slug: spots.slug,
        description: spots.description,
        latitude: spots.latitude,
        longitude: spots.longitude,
        address: spots.address,
        city: spots.city,
        country: spots.country,
        sportTypes: spots.sportTypes,
        spotTypes: spots.spotTypes,
        difficulty: spots.difficulty,
        access: spots.access,
        runup: spots.runup,
        landing: spots.landing,
      },
      image: {
        id: spotImages.id,
        alt: spotImages.alt,
        width: spotImages.width,
        height: spotImages.height,
      },
    })
    .from(spots)
    .leftJoin(
      spotImages,
      and(
        eq(spotImages.spotId, spots.id),
        eq(spotImages.uploadStatus, "uploaded"),
        inArray(spotImages.processingStatus, ["not_required", "ready"]),
        eq(spotImages.moderationStatus, "approved"),
      ),
    )
    .where(and(eq(spots.status, "published"), eq(spots.slug, slug)))
    .orderBy(spotImages.sortOrder, spotImages.createdAt, spotImages.id);

  const spot = rows[0]?.spot;
  if (!spot) return null;

  return {
    ...toPublicSpot(spot),
    images: rows.flatMap(({ image }) => (image ? [image] : [])),
  };
}
