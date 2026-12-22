import { requireAdmin } from "@/server/auth/require-admin";
import { spotUpdateSchema } from "@/features/spots/spot.schemas";
import {
  archiveSpot,
  getAdminSpotById,
  updateSpot,
} from "@/features/spots/server/spot.service";
import {
  spotErrorResponse,
  type SpotErrorContext,
  spotNotFoundResponse,
} from "@/features/spots/server/spot-error-response";
import {
  parseRequestBody,
  parseSpotId,
} from "@/features/spots/server/spot-request";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: Request, context: RouteContext) {
  const { params } = context;

  const logContext: SpotErrorContext = { operation: "admin_spot_get" };

  try {
    const access = await requireAdmin();

    if (!access.ok) {
      return Response.json({ error: access.error }, { status: access.status });
    }
    logContext.actorId = access.actor.userId;

    const idResult = parseSpotId((await params).id);
    if (!idResult.success) return idResult.response;
    logContext.spotId = idResult.data;

    const spot = await getAdminSpotById(idResult.data);

    if (!spot) return spotNotFoundResponse();

    return Response.json({ data: spot });
  } catch (error: unknown) {
    return spotErrorResponse(error, logContext);
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  const { params } = context;

  const logContext: SpotErrorContext = { operation: "spot_update" };

  try {
    const access = await requireAdmin();

    if (!access.ok) {
      return Response.json({ error: access.error }, { status: access.status });
    }
    logContext.actorId = access.actor.userId;

    const idResult = parseSpotId((await params).id);
    if (!idResult.success) return idResult.response;
    logContext.spotId = idResult.data;

    const bodyResult = await parseRequestBody(request, spotUpdateSchema);
    if (!bodyResult.success) return bodyResult.response;

    const updatedSpot = await updateSpot(idResult.data, bodyResult.data);

    if (!updatedSpot) return spotNotFoundResponse();

    return Response.json({ data: updatedSpot });
  } catch (error: unknown) {
    return spotErrorResponse(error, logContext);
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  const { params } = context;

  const logContext: SpotErrorContext = { operation: "spot_archive" };

  try {
    const access = await requireAdmin();

    if (!access.ok) {
      return Response.json({ error: access.error }, { status: access.status });
    }
    logContext.actorId = access.actor.userId;

    const idResult = parseSpotId((await params).id);
    if (!idResult.success) return idResult.response;
    logContext.spotId = idResult.data;

    const archivedSpot = await archiveSpot(idResult.data);

    if (!archivedSpot) return spotNotFoundResponse();

    return Response.json({ data: archivedSpot });
  } catch (error: unknown) {
    return spotErrorResponse(error, logContext);
  }
}
