import { notFound } from "next/navigation";
import { SpotDetails } from "./spot-details";
import { getPublicSpotBySlug } from "@/features/spots/public-spot.service";
import { normalizeSpotSlug } from "@/features/spots/spot.schemas";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Spot details | Spots Map",
  description: "Explore this spot’s location, sports and ratings.",
};

export default async function SpotPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  if (!slug || normalizeSpotSlug(slug) !== slug) notFound();

  const spot = await getPublicSpotBySlug(slug);
  if (!spot) notFound();

  return <SpotDetails spot={spot} />;
}
