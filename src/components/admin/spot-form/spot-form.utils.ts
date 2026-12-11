import {
  normalizeSpotSlug,
  spotCreateSchema,
  type SpotCreateInput,
} from "@/features/spots/spot.schemas";
import { spotFormSchema } from "./spot-form.validation";
import type { SpotFormValues } from "./spot-form.types";

export function toSpotInput(values: SpotFormValues): SpotCreateInput {
  spotFormSchema.validateSync(values, { abortEarly: false });
  return toSpotMetadata(values);
}

export function toSpotMetadata(values: SpotFormValues): SpotCreateInput {
  return spotCreateSchema.parse({
    title: values.title.trim(),
    slug: values.slug.trim() || normalizeSpotSlug(values.title) || "spot",
    description: values.description.trim() || null,
    latitude: Number(values.latitude),
    longitude: Number(values.longitude),
    address: values.address.trim() || null,
    city: values.city.trim() || null,
    country: values.country.trim() || null,
    sportTypes: [...values.sportTypes],
    spotTypes: [...values.spotTypes],
    difficulty: values.difficulty,
    access: values.access,
    runup: values.runup,
    landing: values.landing,
    status: values.status,
  });
}

export function toSpotFormValues(spot: SpotCreateInput): SpotFormValues {
  return {
    title: spot.title,
    slug: spot.slug,
    description: spot.description ?? "",
    latitude: String(spot.latitude),
    longitude: String(spot.longitude),
    address: spot.address ?? "",
    city: spot.city ?? "",
    country: spot.country ?? "",
    sportTypes: spot.sportTypes,
    spotTypes: spot.spotTypes,
    difficulty: spot.difficulty,
    access: spot.access,
    runup: spot.runup,
    landing: spot.landing,
    status: spot.status,
    photos: [],
  };
}
