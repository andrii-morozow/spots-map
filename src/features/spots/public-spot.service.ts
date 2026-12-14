import "server-only";

import { and, arrayContains, between, eq } from "drizzle-orm";
import { getDb } from "@/server/db";
import { spots } from "@/server/db/schema";
import type { PublicSpotMarker } from "@/types/spot";
import type { PublicSpotListQuery } from "./spot-list.schemas";

const markerLimit = 500;

export async function listPublicSpots({
  bbox,
  sport,
  type,
  difficulty,
  city,
}: PublicSpotListQuery) {
  const rows = await getDb()
    .select({
      id: spots.id,
      slug: spots.slug,
      title: spots.title,
      latitude: spots.latitude,
      longitude: spots.longitude,
      difficulty: spots.difficulty,
      sportTypes: spots.sportTypes,
      spotTypes: spots.spotTypes,
      city: spots.city,
    })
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
