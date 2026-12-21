import { describe, expect, it } from "vitest";
import { ZodError } from "zod";
import { spotCreateSchema } from "@/features/spots/spot.schemas";
import { toSpotFormValues, toSpotInput } from "./spot-form.utils";

const spot = spotCreateSchema.parse({
  title: "Café Corner",
  slug: "cafe-corner",
  latitude: 0,
  longitude: 30.52123456,
  city: null,
  sportTypes: ["skate", "bmx"],
  spotTypes: ["ledge"],
});

describe("spot form values", () => {
  it("round-trips saved metadata without including local photos or text fields", () => {
    const savedSpot = {
      ...spot,
      images: [{ id: "image-1", alt: null, width: 900, height: 600 }],
    };
    const values = toSpotFormValues(savedSpot);
    expect(values).toMatchObject({
      latitude: "0",
      longitude: "30.52123456",
      city: "",
      sportTypesText: "skate, bmx",
      photos: [],
    });
    const input = toSpotInput({ ...values, photos: ["local-preview"] }, "edit");
    expect(input).toEqual({
      ...spot,
      description: null,
      address: null,
      country: null,
    });
  });

  it("uses selected types for previews and typed lists for saved spots", () => {
    const values = {
      ...toSpotFormValues(spot),
      slug: "",
      sportTypesText: "bmx, bmx, ",
      spotTypesText: "rail, ledge, rail",
    };
    expect(toSpotInput(values, "preview")).toMatchObject({
      slug: "cafe-corner",
      sportTypes: ["skate", "bmx"],
      spotTypes: ["ledge"],
    });
    expect(
      toSpotInput({ ...values, slug: "North_Corner" }, "create"),
    ).toMatchObject({
      slug: "north-corner",
      sportTypes: ["bmx"],
      spotTypes: ["rail", "ledge"],
    });
  });

  it("rejects blank coordinates and incomplete published spots before saving", () => {
    const values = toSpotFormValues(spot);
    expect(() => toSpotInput({ ...values, latitude: " " }, "create")).toThrow(
      ZodError,
    );
    expect(() =>
      toSpotInput({ ...values, status: "published" }, "edit"),
    ).toThrow(ZodError);
  });
});
