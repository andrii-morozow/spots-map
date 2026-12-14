import { listPublicSpots } from "@/features/spots/public-spot.service";
import {
  invalidSpotFiltersResponse,
  spotErrorResponse,
} from "@/features/spots/server/spot-error-response";
import {
  parseSpotListQuery,
  publicSpotListQuerySchema,
} from "@/features/spots/spot-list.schemas";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const result = parseSpotListQuery(publicSpotListQuerySchema, searchParams);

    if (!result.success) {
      return invalidSpotFiltersResponse(result.error);
    }

    return Response.json(await listPublicSpots(result.data));
  } catch (error: unknown) {
    return spotErrorResponse(error);
  }
}
