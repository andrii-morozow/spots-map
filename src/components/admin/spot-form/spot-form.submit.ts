import { z } from "zod";
import {
  spotIdSchema,
  type SpotCreateInput,
} from "@/features/spots/spot.schemas";

const savedSpotSchema = z.object({ data: z.object({ id: spotIdSchema }) });
const saveErrorSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    details: z.array(z.object({ field: z.string() })).optional(),
  }),
});

export const saveFailureMessage =
  "The spot could not be saved. Please try again later.";
const unconfirmedSave =
  "We couldn't confirm the save. Check the spot list before trying again.";

function saveErrorMessage(status: number, body: unknown) {
  if (status === 401) return "Sign in again to save this spot.";
  if (status === 403) return "You need admin access to save this spot.";
  if (status === 404)
    return "This spot could not be found. Check the spot list.";

  const result = saveErrorSchema.safeParse(body);
  if (result.success) {
    const { code, message, details } = result.data.error;
    if (status === 409 && code === "CONFLICT") {
      return "This slug is already in use. Choose a different slug.";
    }
    if (status === 400 && code === "VALIDATION_ERROR") {
      if (message === "Published spots require all four ratings") {
        return "Add all four ratings before publishing.";
      }
      if (details?.some(({ field }) => field === "slug")) {
        return "Enter a slug using letters a–z or numbers.";
      }
      return "Check the spot details and ratings before saving again.";
    }
  }
  return saveFailureMessage;
}

type SaveResult = { id: string } | { error: string };

export async function persistSpot(
  input: SpotCreateInput,
  spotId?: string,
): Promise<SaveResult> {
  const url = spotId ? `/api/admin/spots/${spotId}/` : "/api/admin/spots/";
  const options = {
    method: spotId ? "PATCH" : "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  };

  let response: Response;
  try {
    response = await fetch(url, options);
  } catch {
    return {
      error: `We couldn't confirm the save. Check your connection and the spot list before trying again.`,
    };
  }

  const body: unknown = await response.json().catch(() => undefined);
  if (!response.ok) return { error: saveErrorMessage(response.status, body) };

  const result = savedSpotSchema.safeParse(body);
  if (!result.success) return { error: unconfirmedSave };
  return result.data.data;
}
