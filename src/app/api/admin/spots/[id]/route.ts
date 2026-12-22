import { requireAdmin } from "@/server/auth/require-admin";
import { spotIdSchema, spotUpdateSchema } from "@/features/spots/spot.schemas";
import {
  archiveSpot,
  getAdminSpotById,
  updateSpot,
} from "@/features/spots/server/spot.service";
import {
  invalidSpotDataResponse,
  invalidSpotIdResponse,
  spotErrorResponse,
  spotNotFoundResponse,
  validationErrorResponse,
} from "@/features/spots/server/spot-error-response";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: Request, context: RouteContext) {
  const { params } = context;

  try {
    const access = await requireAdmin();

    if (!access.ok) {
      return Response.json({ error: access.error }, { status: access.status });
    }

    const { id } = await params;
    const result = spotIdSchema.safeParse(id);

    if (!result.success) {
      return invalidSpotIdResponse();
    }

    const spot = await getAdminSpotById(result.data);

    if (!spot) return spotNotFoundResponse();

    return Response.json({ data: spot });
  } catch (error: unknown) {
    return spotErrorResponse(error);
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  const { params } = context;

  try {
    const access = await requireAdmin();

    if (!access.ok) {
      return Response.json({ error: access.error }, { status: access.status });
    }

    const { id } = await params;

    const idResult = spotIdSchema.safeParse(id);

    if (!idResult.success) {
      return invalidSpotIdResponse();
    }

    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return validationErrorResponse("Invalid JSON body");
    }

    const bodyResult = spotUpdateSchema.safeParse(body);

    if (!bodyResult.success) {
      return invalidSpotDataResponse(bodyResult.error);
    }

    const updatedSpot = await updateSpot(idResult.data, bodyResult.data);

    if (!updatedSpot) return spotNotFoundResponse();

    return Response.json({ data: updatedSpot });
  } catch (error: unknown) {
    return spotErrorResponse(error);
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  const { params } = context;

  try {
    const access = await requireAdmin();

    if (!access.ok) {
      return Response.json({ error: access.error }, { status: access.status });
    }

    const { id } = await params;

    const idResult = spotIdSchema.safeParse(id);

    if (!idResult.success) {
      return invalidSpotIdResponse();
    }

    const archivedSpot = await archiveSpot(idResult.data);

    if (!archivedSpot) return spotNotFoundResponse();

    return Response.json({ data: archivedSpot });
  } catch (error: unknown) {
    return spotErrorResponse(error);
  }
}
