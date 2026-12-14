import type { Rating } from "@/constants/spot-ratings";
import type { NewSpot, Spot } from "@/server/db/schema";

export type { Spot, NewSpot, Rating };
export type { SportType, SpotType, SpotStatus } from "@/constants/spot";

export type PublicSpotMarker = Pick<
  Spot,
  | "id"
  | "slug"
  | "title"
  | "latitude"
  | "longitude"
  | "sportTypes"
  | "spotTypes"
  | "city"
> & {
  difficulty: Rating;
  thumbnailUrl: string | null;
};
