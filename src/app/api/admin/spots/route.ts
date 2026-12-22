import { requireAdmin } from "@/server/auth/require-admin";
import {
  createSpot,
  listAdminSpots,
} from "@/features/spots/server/spot.service";
import { viewportResult } from "@/features/spots/server/spot-viewport";
import {
  invalidSpotFiltersResponse,
  spotErrorResponse,
  type SpotErrorContext,
} from "@/features/spots/server/spot-error-response";
import { parseRequestBody } from "@/features/spots/server/spot-request";
import {
  adminSpotListQuerySchema,
  parseSpotListQuery,
} from "@/features/spots/spot-list.schemas";
import { spotCreateSchema } from "@/features/spots/spot.schemas";
import { isSpotPreview } from "@/features/spots/spot-preview";
import { listSampleSpots } from "@/mocks/skate-spots";

export async function GET(request: Request) {
  const logContext: SpotErrorContext = { operation: "admin_spot_list" };

  try {
    const access = await requireAdmin();

    if (!access.ok) {
      return Response.json({ error: access.error }, { status: access.status });
    }
    logContext.actorId = access.actor.userId;

    const { searchParams } = new URL(request.url);
    const result = parseSpotListQuery(adminSpotListQuerySchema, searchParams);

    if (!result.success) {
      return invalidSpotFiltersResponse(result.error);
    }

    const spots = isSpotPreview()
      ? listSampleSpots(result.data)
      : await listAdminSpots(result.data);

    return Response.json(
      result.data.bbox ? viewportResult(spots) : { data: spots },
    );
  } catch (error: unknown) {
    return spotErrorResponse(error, logContext);
  }
}

export async function POST(request: Request) {
  const logContext: SpotErrorContext = { operation: "spot_create" };

  try {
    const access = await requireAdmin();

    if (!access.ok) {
      return Response.json({ error: access.error }, { status: access.status });
    }
    logContext.actorId = access.actor.userId;

    const bodyResult = await parseRequestBody(request, spotCreateSchema);
    if (!bodyResult.success) return bodyResult.response;

    const spot = await createSpot(bodyResult.data, access.actor.userId);

    return Response.json({ data: spot }, { status: 201 });
  } catch (error: unknown) {
    return spotErrorResponse(error, logContext);
  }
}
