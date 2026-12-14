import type { Rating } from "@/constants/spot-ratings";
import type { NewSpot, Spot, SpotImage } from "@/server/db/schema";

export type { Spot, NewSpot, Rating };
export type { SportType, SpotType, SpotStatus } from "@/constants/spot";

type PublicSpotFields = Pick<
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
};

export type PublicSpotMarker = PublicSpotFields & {
  thumbnailUrl: string | null;
};

export type PublicSpotImage = Pick<
  SpotImage,
  "id" | "alt" | "width" | "height"
>;

export type PublicSpotDetail = PublicSpotFields &
  Pick<Spot, "description" | "address" | "country"> & {
    access: Rating;
    runup: Rating;
    landing: Rating;
    images: PublicSpotImage[];
  };
