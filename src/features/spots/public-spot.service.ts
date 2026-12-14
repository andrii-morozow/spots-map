import "server-only";

import { and, arrayContains, between, eq, inArray } from "drizzle-orm";
import { getDb } from "@/server/db";
import { spotImages, spots } from "@/server/db/schema";
import type { PublicSpotDetail, PublicSpotMarker } from "@/types/spot";
import type { PublicSpotListQuery } from "./spot-list.schemas";

const markerLimit = 500;

const publicSpotFields = {
  id: spots.id,
  slug: spots.slug,
  title: spots.title,
  latitude: spots.latitude,
  longitude: spots.longitude,
  difficulty: spots.difficulty,
  sportTypes: spots.sportTypes,
  spotTypes: spots.spotTypes,
  city: spots.city,
};

export async function listPublicSpots({
  bbox,
  sport,
  type,
  difficulty,
  city,
}: PublicSpotListQuery) {
  const rows = await getDb()
    .select(publicSpotFields)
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
    ...row,
    difficulty: row.difficulty!,
    thumbnailUrl: null,
  }));

  return { data, meta: { truncated: data.length === markerLimit } };
}

export async function getPublicSpotBySlug(
  slug: string,
): Promise<PublicSpotDetail | null> {
  const rows = await getDb()
    .select({
      spot: {
        ...publicSpotFields,
        description: spots.description,
        address: spots.address,
        country: spots.country,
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
    ...spot,
    difficulty: spot.difficulty!,
    access: spot.access!,
    runup: spot.runup!,
    landing: spot.landing!,
    images: rows.flatMap(({ image }) => (image ? [image] : [])),
  };
}
