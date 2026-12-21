import {
  normalizeSpotSlug,
  spotCreateSchema,
  type SpotCreateInput,
} from "@/features/spots/spot.schemas";
import type { SpotFormProps, SpotFormValues } from "./spot-form.types";

export function parseTypeList(value: string | string[]) {
  const items = typeof value === "string" ? value.split(",") : value;
  return [...new Set(items.map((item) => item.trim()).filter(Boolean))];
}

export function toSpotInput(
  values: SpotFormValues,
  mode: SpotFormProps["mode"] = "preview",
): SpotCreateInput {
  const preview = mode === "preview";
  return spotCreateSchema.parse({
    title: values.title,
    slug: preview
      ? values.slug.trim() || normalizeSpotSlug(values.title) || "spot"
      : values.slug,
    description: values.description.trim() || null,
    latitude: values.latitude.trim() ? Number(values.latitude) : undefined,
    longitude: values.longitude.trim() ? Number(values.longitude) : undefined,
    address: values.address.trim() || null,
    city: values.city.trim() || null,
    country: values.country.trim() || null,
    sportTypes: parseTypeList(
      preview ? values.sportTypes : values.sportTypesText,
    ),
    spotTypes: parseTypeList(preview ? values.spotTypes : values.spotTypesText),
    difficulty: values.difficulty,
    access: values.access,
    runup: values.runup,
    landing: values.landing,
    status: values.status,
  });
}

export function toSpotFormValues(spot?: SpotCreateInput): SpotFormValues {
  return {
    title: spot?.title ?? "",
    slug: spot?.slug ?? "",
    description: spot?.description ?? "",
    latitude: spot?.latitude.toString() ?? "",
    longitude: spot?.longitude.toString() ?? "",
    address: spot?.address ?? "",
    city: spot?.city ?? "",
    country: spot?.country ?? "",
    sportTypes: spot?.sportTypes ?? [],
    spotTypes: spot?.spotTypes ?? [],
    sportTypesText: spot?.sportTypes.join(", ") ?? "",
    spotTypesText: spot?.spotTypes.join(", ") ?? "",
    difficulty: spot?.difficulty ?? null,
    access: spot?.access ?? null,
    runup: spot?.runup ?? null,
    landing: spot?.landing ?? null,
    status: spot?.status ?? "draft",
    photos: [],
  };
}
