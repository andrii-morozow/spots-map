import "server-only";

import { and, arrayContains, between, desc, eq } from "drizzle-orm";

import { getDb } from "@/server/db";
import { spots } from "@/server/db/schema";
import type { AdminSpotListQuery } from "../spot-list.schemas";
import type { SpotCreateInput, SpotUpdateInput } from "../spot.schemas";
import { markerLimit } from "./spot-viewport";

export async function listAdminSpots({
  bbox,
  sport,
  type,
  difficulty,
  city,
  status,
}: AdminSpotListQuery = {}) {
  const query = getDb()
    .select()
    .from(spots)
    .where(
      and(
        bbox ? between(spots.latitude, bbox.south, bbox.north) : undefined,
        bbox ? between(spots.longitude, bbox.west, bbox.east) : undefined,
        sport ? arrayContains(spots.sportTypes, [sport]) : undefined,
        type ? arrayContains(spots.spotTypes, [type]) : undefined,
        difficulty === undefined ? undefined : eq(spots.difficulty, difficulty),
        city ? eq(spots.city, city) : undefined,
        status ? eq(spots.status, status) : undefined,
      ),
    );

  return bbox
    ? query.orderBy(desc(spots.updatedAt), spots.id).limit(markerLimit)
    : query.orderBy(desc(spots.updatedAt));
}

export async function getAdminSpotById(id: string) {
  const [spot] = await getDb()
    .select()
    .from(spots)
    .where(eq(spots.id, id))
    .limit(1);

  return spot ?? null;
}

export async function createSpot(input: SpotCreateInput, userId: string) {
  const [spot] = await getDb()
    .insert(spots)
    .values({ ...input, createdBy: userId })
    .returning();

  return spot;
}

export async function updateSpot(id: string, input: SpotUpdateInput) {
  const [spot] = await getDb()
    .update(spots)
    .set(input)
    .where(eq(spots.id, id))
    .returning();

  return spot ?? null;
}

export async function archiveSpot(id: string) {
  const [spot] = await getDb()
    .update(spots)
    .set({ status: "archived" })
    .where(eq(spots.id, id))
    .returning();

  return spot ?? null;
}
