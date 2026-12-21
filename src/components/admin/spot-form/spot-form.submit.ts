import { z } from "zod";
import {
  spotIdSchema,
  type SpotCreateInput,
} from "@/features/spots/spot.schemas";

const savedSpotSchema = z.object({ data: z.object({ id: spotIdSchema }) });
const saveErrorSchema = z.object({ error: z.object({ message: z.string() }) });

export async function persistSpot(input: SpotCreateInput, spotId?: string) {
  const url = spotId ? `/api/admin/spots/${spotId}/` : "/api/admin/spots/";
  const response = await fetch(url, {
    method: spotId ? "PATCH" : "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const body: unknown = await response.json().catch(() => undefined);

  if (!response.ok) {
    const error = saveErrorSchema.safeParse(body);
    throw new Error(
      error.success ? error.data.error.message : "The spot could not be saved.",
    );
  }

  return savedSpotSchema.parse(body).data;
}
