import { yupToFormErrors } from "formik";
import {
  array,
  mixed,
  object,
  string,
  ValidationError,
  type AnyObjectSchema,
} from "yup";
import {
  spotStatuses,
  spotTypes,
  sportTypes,
  type SpotStatus,
} from "@/constants/spot";
import type { Rating, SpotType, SportType } from "@/types/spot";
import { ratings } from "@/constants/spot-ratings";
import { normalizeSpotSlug } from "@/features/spots/spot.schemas";
import type { SpotFormValues } from "./spot-form.types";

type SpotValidationSchema = Pick<
  AnyObjectSchema,
  "validateSync" | "isValidSync"
>;

function coordinateSchema(label: string, min: number, max: number) {
  const message = `Enter ${label} between ${min} and ${max}, using a decimal point.`;
  return string()
    .trim()
    .required(message)
    .test("coordinate", message, (value) => {
      if (!value) return true;
      const number = Number(value);
      return Number.isFinite(number) && number >= min && number <= max;
    });
}

function ratingSchema(label: string) {
  const message = `Select a rating for ${label}.`;
  return mixed<Rating>()
    .oneOf(ratings, message)
    .nullable()
    .default(null)
    .when("status", {
      is: "published",
      then: (schema) => schema.required(message),
    });
}

const commonDetailsSchema = object({
  title: string().trim().required("Enter a name."),
  latitude: coordinateSchema("latitude", -90, 90),
  longitude: coordinateSchema("longitude", -180, 180),
});

export function parseTypeList(value: string) {
  return [
    ...new Set(
      value
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean),
    ),
  ];
}

function typeListSchema(options: readonly string[], label: string) {
  return string().test(
    "supported-types",
    `Use supported ${label}: ${options.join(", ")}.`,
    (value) =>
      parseTypeList(value ?? "").every((item) => options.includes(item)),
  );
}

export const metadataDetailsSchema = commonDetailsSchema.shape({
  slug: string().test(
    "slug",
    "Enter a slug using letters a–z or numbers.",
    (value) => Boolean(normalizeSpotSlug(value ?? "")),
  ),
  city: string().trim(),
  sportTypesText: typeListSchema(sportTypes, "sports"),
  spotTypesText: typeListSchema(spotTypes, "spot types"),
  status: mixed<SpotStatus>().oneOf(spotStatuses).required("Choose a status."),
});

export const detailsSchema = commonDetailsSchema.shape({
  city: string().trim().required("Enter a city."),
  sportTypes: array()
    .of(
      mixed<SportType>()
        .oneOf(sportTypes, "Choose a supported sport.")
        .required(),
    )
    .default([]),
  spotTypes: array()
    .of(
      mixed<SpotType>()
        .oneOf(spotTypes, "Choose a type.")
        .required("Choose a type."),
    )
    .default([])
    .min(1, "Choose a type.")
    .required("Choose a type."),
});

export const ratingsSchema = object({
  difficulty: ratingSchema("Difficulty"),
  access: ratingSchema("Access"),
  runup: ratingSchema("Run-up"),
  landing: ratingSchema("Landing"),
});

export const photosSchema = object({
  photos: array()
    .of(string().optional())
    .required("Add at least one photo.")
    .test("required-photo", "Add at least one photo.", (photos) =>
      photos?.some((photo) => Boolean(photo?.trim())),
    ),
});

export const spotFormSchema = detailsSchema
  .concat(ratingsSchema)
  .concat(photosSchema);

export const metadataFormSchema = metadataDetailsSchema.concat(ratingsSchema);

function getValidationError(
  schema: SpotValidationSchema,
  values: SpotFormValues,
) {
  try {
    schema.validateSync(values, { abortEarly: false });
    return null;
  } catch (error) {
    if (error instanceof ValidationError) return error;
    throw error;
  }
}

export function getInitialErrors(
  values: SpotFormValues,
  schema: SpotValidationSchema = spotFormSchema,
) {
  const error = getValidationError(schema, values);
  return error ? yupToFormErrors<SpotFormValues>(error) : {};
}

export function getDetailsErrors(
  values: SpotFormValues,
  schema: SpotValidationSchema = detailsSchema,
): string[] {
  const errors = getValidationError(schema, values)?.inner ?? [];
  return [
    ...new Set(
      errors
        .filter(
          (error) => error.path !== "latitude" && error.path !== "longitude",
        )
        .map((error) => error.message),
    ),
  ];
}

export function getRatingErrors(values: SpotFormValues): string[] {
  return [...new Set(getValidationError(ratingsSchema, values)?.errors ?? [])];
}

export function hasRequiredDetails(
  values: SpotFormValues,
  schema: SpotValidationSchema = detailsSchema,
) {
  return schema.isValidSync(values);
}

export function hasRequiredRatings(values: SpotFormValues) {
  return ratingsSchema.isValidSync(values);
}

export function hasRequiredPhotos(values: SpotFormValues) {
  return photosSchema.isValidSync(values);
}
