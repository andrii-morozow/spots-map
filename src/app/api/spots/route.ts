import { listPublicSpots } from "@/features/spots/public-spot.service";
import { viewportResult } from "@/features/spots/server/spot-viewport";
import { isSpotPreview } from "@/features/spots/spot-preview";
import { listSampleSpots } from "@/mocks/skate-spots";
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

    if (isSpotPreview()) {
      const data = listSampleSpots(result.data).flatMap(
        ({ status, ...spot }) => (status === "published" ? [spot] : []),
      );
      return Response.json(viewportResult(data));
    }

    return Response.json(await listPublicSpots(result.data));
  } catch (error: unknown) {
    return spotErrorResponse(error, { operation: "public_spot_list" });
  }
}
