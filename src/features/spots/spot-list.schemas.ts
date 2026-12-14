import { z } from "zod";
import { sportTypes, spotStatuses, spotTypes } from "@/constants/spot";
import { latitudeSchema, longitudeSchema, ratingSchema } from "./spot.schemas";

const coordinateParamSchema = z
  .string()
  .trim()
  .regex(
    /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i,
    "Expected a decimal coordinate",
  )
  .transform(Number);

const latitudeParamSchema = coordinateParamSchema.pipe(latitudeSchema);
const longitudeParamSchema = coordinateParamSchema.pipe(longitudeSchema);

const bboxSchema = z
  .string()
  .transform((value) => value.split(","))
  .pipe(
    z.tuple([
      latitudeParamSchema,
      latitudeParamSchema,
      longitudeParamSchema,
      longitudeParamSchema,
    ]),
  )
  .transform(([north, south, east, west]) => ({ north, south, east, west }))
  .refine(({ north, south }) => north >= south, {
    message: "North must be greater than or equal to south",
  })
  .refine(({ east, west }) => east >= west, {
    message: "Bounds across the antimeridian are unsupported",
  });

const spotListQuerySchema = z.object({
  bbox: bboxSchema.optional(),
  sport: z.enum(sportTypes).optional(),
  type: z.enum(spotTypes).optional(),
  difficulty: z
    .string()
    .regex(/^\d+$/, "Expected a whole-number rating")
    .transform(Number)
    .pipe(ratingSchema)
    .optional(),
  city: z.string().trim().min(1).optional(),
});

export const adminSpotListQuerySchema = spotListQuerySchema.extend({
  status: z.enum(spotStatuses).optional(),
});

const maxPublicSpanDegrees = 5;

export const publicSpotListQuerySchema = spotListQuerySchema.extend({
  bbox: bboxSchema.refine(
    ({ north, south, east, west }) =>
      north - south <= maxPublicSpanDegrees &&
      east - west <= maxPublicSpanDegrees,
    {
      message: `Public bounds cannot exceed ${maxPublicSpanDegrees} degrees per axis`,
    },
  ),
});

export function parseSpotListQuery<T extends z.ZodObject>(
  schema: T,
  searchParams: URLSearchParams,
) {
  const filters = Object.fromEntries(
    Object.keys(schema.shape).map((field) => {
      const values = searchParams.getAll(field);
      // Preserve duplicates so the single-value schemas reject them.
      return [field, values.length > 1 ? values : values[0]];
    }),
  );
  return z.safeParse(schema, filters);
}

export type AdminSpotListQuery = z.infer<typeof adminSpotListQuerySchema>;
export type PublicSpotListQuery = z.infer<typeof publicSpotListQuerySchema>;
