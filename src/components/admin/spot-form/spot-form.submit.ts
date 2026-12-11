import { z } from "zod";
import {
  spotIdSchema,
  type SpotCreateInput,
} from "@/features/spots/spot.schemas";
import type { SpotFormValues } from "./spot-form.types";
import { toSpotInput } from "./spot-form.utils";

export function saveSpot(values: SpotFormValues) {
  const payload = toSpotInput(values);
  // The standalone prototype previews its payload locally.
  console.log("spot payload", payload);
  return payload;
}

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
