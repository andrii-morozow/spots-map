import { describe, expect, it } from "vitest";
import {
  adminSpotListQuerySchema,
  parseSpotListQuery,
  publicSpotListQuerySchema,
} from "./spot-list.schemas";

function parsePublic(query: string) {
  return parseSpotListQuery(
    publicSpotListQuerySchema,
    new URLSearchParams(query),
  );
}

describe("public spot filters", () => {
  it("parses inclusive north,south,east,west bounds and only public filters", () => {
    const result = parsePublic(
      "bbox=90,85,-175,-180&sport=bmx&type=rail&difficulty=3&city=%20Kyiv%20&status=draft",
    );
    expect(result).toEqual({
      success: true,
      data: {
        bbox: { north: 90, south: 85, east: -175, west: -180 },
        sport: "bmx",
        type: "rail",
        difficulty: 3,
        city: "Kyiv",
      },
    });
  });

  it("accepts a single point", () => {
    expect(parsePublic("bbox=-90,-90,180,180").success).toBe(true);
  });

  it.each([
    "",
    "bbox=51,50,31",
    "bbox=51,50,31,30,29",
    "bbox=51,,31,30",
    "bbox=NaN,50,31,30",
    "bbox=91,89,31,30",
    "bbox=51,50,181,179",
    "bbox=50,51,31,30",
    "bbox=51,50,-179,179",
    "bbox=55.01,50,31,30",
    "bbox=51,50,35.01,30",
    "bbox=51,50,31,30&bbox=51,50,31,30",
    "bbox=51,50,31,30&sport=bmx&sport=skate",
    "bbox=51,50,31,30&type=unknown",
    "bbox=51,50,31,30&difficulty=0",
    "bbox=51,50,31,30&city=%20",
  ])("rejects invalid public query '%s'", (query) => {
    expect(parsePublic(query).success).toBe(false);
  });

  it("keeps bounds optional and unrestricted in size for admins", () => {
    expect(adminSpotListQuerySchema.safeParse({}).success).toBe(true);
    expect(
      adminSpotListQuerySchema.safeParse({ bbox: "90,-90,180,-180" }).success,
    ).toBe(true);
  });
});
