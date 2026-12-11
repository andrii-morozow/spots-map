import { requireAdmin } from "@/server/auth/require-admin";
import {
  createSpot,
  listAdminSpots,
} from "@/features/spots/server/spot.service";
import { spotErrorResponse } from "@/features/spots/server/spot-error-response";
import { adminSpotListQuerySchema } from "@/features/spots/spot-list.schemas";
import { spotCreateSchema } from "@/features/spots/spot.schemas";

export async function GET(request: Request) {
  try {
    const access = await requireAdmin();

    if (!access.ok) {
      return Response.json({ error: access.error }, { status: access.status });
    }

    const { searchParams } = new URL(request.url);
    const filters = Object.fromEntries(
      Object.keys(adminSpotListQuerySchema.shape).map((field) => {
        const values = searchParams.getAll(field);
        return [field, values.length > 1 ? values : values[0]];
      }),
    );
    const result = adminSpotListQuerySchema.safeParse(filters);

    if (!result.success) {
      return Response.json(
        {
          error: {
            code: "VALIDATION_ERROR",
            message: "Invalid spot filters",
            details: result.error.issues.map((issue) => ({
              field: issue.path.join(".") || "_root",
              message: issue.message,
            })),
          },
        },
        { status: 400 },
      );
    }

    const spots = await listAdminSpots(result.data);

    return Response.json({ data: spots });
  } catch (error: unknown) {
    return spotErrorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const access = await requireAdmin();

    if (!access.ok) {
      return Response.json({ error: access.error }, { status: access.status });
    }

    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return Response.json(
        {
          error: {
            code: "VALIDATION_ERROR",
            message: "Invalid JSON body",
          },
        },
        { status: 400 },
      );
    }

    const result = spotCreateSchema.safeParse(body);

    if (!result.success) {
      return Response.json(
        {
          error: {
            code: "VALIDATION_ERROR",
            message: "Invalid spot data",
            details: result.error.issues.map((issue) => ({
              field: issue.path.join(".") || "_root",
              message: issue.message,
            })),
          },
        },
        { status: 400 },
      );
    }

    const spot = await createSpot(result.data, access.actor.userId);

    return Response.json({ data: spot }, { status: 201 });
  } catch (error: unknown) {
    return spotErrorResponse(error);
  }
}
