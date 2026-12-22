import "server-only";

import type { ZodType } from "zod";
import { spotIdSchema } from "../spot.schemas";
import {
  invalidSpotDataResponse,
  invalidSpotIdResponse,
  validationErrorResponse,
} from "./spot-error-response";

type ParseResult<T> =
  | { success: true; data: T }
  | { success: false; response: Response };

export function parseSpotId(id: string): ParseResult<string> {
  const result = spotIdSchema.safeParse(id);
  return result.success
    ? result
    : { success: false, response: invalidSpotIdResponse() };
}

export async function parseRequestBody<T>(
  request: Request,
  schema: ZodType<T>,
): Promise<ParseResult<T>> {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return {
      success: false,
      response: validationErrorResponse("Invalid JSON body"),
    };
  }

  const result = schema.safeParse(body);
  return result.success
    ? result
    : { success: false, response: invalidSpotDataResponse(result.error) };
}
