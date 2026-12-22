import type { Rating } from "@/constants/spot-ratings";
import type { SpotImage } from "@/server/db/schema/spot-images";
import type { Spot } from "@/server/db/schema/spots";

type SpotSummary = Pick<
  Spot,
  "id" | "slug" | "title" | "city" | "sportTypes" | "spotTypes"
>;

export type PublicSpotSummary = SpotSummary & { difficulty: Rating };
export type AdminSpotSummary = SpotSummary &
  Pick<Spot, "difficulty" | "status">;

export type SpotCoordinates = Pick<Spot, "latitude" | "longitude">;
export type SpotPoint = SpotCoordinates & Pick<Spot, "id">;
export type PopupSpot = SpotPoint &
  Pick<Spot, "title" | "slug" | "city" | "difficulty"> &
  Partial<Pick<Spot, "status">>;

export type PublicSpot = PublicSpotSummary &
  SpotPoint &
  Pick<Spot, "description" | "address" | "country"> & {
    access: Rating;
    runup: Rating;
    landing: Rating;
  };

export type PublicSpotMarker = PublicSpot & { thumbnailUrl: string | null };

export type AdminSpotMarker = AdminSpotSummary & SpotPoint;

export type SpotMarkerByMode = {
  public: PublicSpotMarker;
  admin: AdminSpotMarker;
};

export type PublicSpotImage = Pick<
  SpotImage,
  "id" | "alt" | "width" | "height"
>;

export type PublicSpotDetail = PublicSpot & { images: PublicSpotImage[] };
