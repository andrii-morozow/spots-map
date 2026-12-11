import { yupToFormErrors } from "formik";
import {
  array,
  mixed,
  object,
  string,
  ValidationError,
  type AnyObjectSchema,
} from "yup";
import { spotTypes, sportTypes } from "@/constants/spot";
import type { Rating, SpotType, SportType } from "@/types/spot";
import { ratings } from "@/constants/spot-ratings";
import type { SpotFormValues } from "./spot-form.types";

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

const spotTypeList = array()
  .of(
    mixed<SpotType>()
      .oneOf(spotTypes, "Choose a type.")
      .required("Choose a type."),
  )
  .default([]);

export const metadataDetailsSchema = object({
  title: string().trim().required("Enter a name."),
  city: string().trim(),
  sportTypes: array()
    .of(
      mixed<SportType>()
        .oneOf(sportTypes, "Choose a supported sport.")
        .required(),
    )
    .default([]),
  spotTypes: spotTypeList,
  latitude: coordinateSchema("latitude", -90, 90),
  longitude: coordinateSchema("longitude", -180, 180),
});

export const detailsSchema = metadataDetailsSchema.shape({
  city: string().trim().required("Enter a city."),
  spotTypes: spotTypeList.min(1, "Choose a type.").required("Choose a type."),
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

function getValidationError(schema: AnyObjectSchema, values: SpotFormValues) {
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
  schema: AnyObjectSchema = spotFormSchema,
) {
  const error = getValidationError(schema, values);
  return error ? yupToFormErrors<SpotFormValues>(error) : {};
}

export function getDetailsErrors(
  values: SpotFormValues,
  schema: AnyObjectSchema = detailsSchema,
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
  schema: AnyObjectSchema = detailsSchema,
) {
  return schema.isValidSync(values);
}

export function hasRequiredRatings(values: SpotFormValues) {
  return ratingsSchema.isValidSync(values);
}

export function hasRequiredPhotos(values: SpotFormValues) {
  return photosSchema.isValidSync(values);
}
