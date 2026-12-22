import { getPublicSpotBySlug } from "@/features/spots/public-spot.service";
import { spotSlugSchema } from "@/features/spots/spot.schemas";
import {
  spotErrorResponse,
  spotNotFoundResponse,
  validationErrorResponse,
} from "@/features/spots/server/spot-error-response";

type RouteContext = {
  params: Promise<{ slug: string }>;
};

export async function GET(_request: Request, { params }: RouteContext) {
  try {
    const { slug } = await params;
    if (!spotSlugSchema.safeParse(slug).success) {
      return validationErrorResponse("Invalid spot slug", [
        {
          field: "slug",
          message:
            "Use lowercase letters, digits and single hyphens between words.",
        },
      ]);
    }

    const spot = await getPublicSpotBySlug(slug);
    if (!spot) return spotNotFoundResponse();

    return Response.json({ data: spot });
  } catch (error: unknown) {
    return spotErrorResponse(error, { operation: "public_spot_get" });
  }
}
