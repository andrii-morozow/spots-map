import {
  normalizeSpotSlug,
  spotCreateSchema,
  type SpotCreateInput,
} from "@/features/spots/spot.schemas";
import { parseTypeList, spotFormSchema } from "./spot-form.validation";
import type { SpotFormValues } from "./spot-form.types";

export function toSpotInput(values: SpotFormValues): SpotCreateInput {
  spotFormSchema.validateSync(values, { abortEarly: false });
  return toSpotMetadata({
    ...values,
    slug: values.slug.trim() || normalizeSpotSlug(values.title) || "spot",
    sportTypesText: values.sportTypes.join(", "),
    spotTypesText: values.spotTypes.join(", "),
  });
}

export function toSpotMetadata(values: SpotFormValues): SpotCreateInput {
  return spotCreateSchema.parse({
    title: values.title.trim(),
    slug: values.slug,
    description: values.description.trim() || null,
    latitude: Number(values.latitude),
    longitude: Number(values.longitude),
    address: values.address.trim() || null,
    city: values.city.trim() || null,
    country: values.country.trim() || null,
    sportTypes: parseTypeList(values.sportTypesText),
    spotTypes: parseTypeList(values.spotTypesText),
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
    sportTypesText: spot.sportTypes.join(", "),
    spotTypesText: spot.spotTypes.join(", "),
    difficulty: spot.difficulty,
    access: spot.access,
    runup: spot.runup,
    landing: spot.landing,
    status: spot.status,
    photos: [],
  };
}
