import { getPublicSpotBySlug } from "@/features/spots/public-spot.service";
import { spotErrorResponse } from "@/features/spots/server/spot-error-response";

type RouteContext = {
  params: Promise<{ slug: string }>;
};

export async function GET(_request: Request, { params }: RouteContext) {
  try {
    const { slug } = await params;
    const spot = await getPublicSpotBySlug(slug);

    if (!spot) {
      return Response.json(
        { error: { code: "NOT_FOUND", message: "Spot not found" } },
        { status: 404 },
      );
    }

    return Response.json({ data: spot });
  } catch (error: unknown) {
    return spotErrorResponse(error);
  }
}
