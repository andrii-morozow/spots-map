import { drizzle, type RemoteCallback } from "drizzle-orm/pg-proxy";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "./route";

const query = vi.hoisted(() => vi.fn<RemoteCallback>());

vi.mock("server-only", () => ({}));
vi.mock("@/server/db", () => ({ getDb: () => drizzle(query) }));

const bbox = "bbox=51,50,31,30";
const marker = {
  id: "62afdb30-96c8-4efb-8766-60ee0864f0ea",
  slug: "kyiv-rail",
  title: "Kyiv rail",
  latitude: 50.45,
  longitude: 30.52,
  difficulty: 3,
  sportTypes: ["skate", "bmx"],
  spotTypes: ["rail"],
  city: "Kyiv",
};

function list(params: string) {
  return GET(new Request(`http://localhost/api/spots?${params}`));
}

describe("GET /api/spots", () => {
  beforeEach(() => {
    query.mockReset().mockResolvedValue({ rows: [] });
  });

  it("only selects public marker fields within the requested bounds", async () => {
    query.mockResolvedValueOnce({ rows: [Object.values(marker)] });

    const response = await list(`${bbox}&status=draft&status=archived`);

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      data: [{ ...marker, thumbnailUrl: null }],
      meta: { truncated: false },
    });
    expect(query).toHaveBeenCalledOnce();
    const [sql, params] = query.mock.calls[0];
    expect(sql).toContain(
      'select "id", "slug", "title", "latitude", "longitude", "difficulty", "sport_types", "spot_types", "city" from "spots"',
    );
    expect(sql).toContain(
      'where ("spots"."status" = $1 and "spots"."latitude" between $2 and $3 and "spots"."longitude" between $4 and $5)',
    );
    expect(sql).toContain('order by "spots"."id" limit $6');
    expect(params).toEqual(["published", 50, 51, 30, 31, 500]);
  });

  it.each([
    ["sport=skate", '"sport_types" @>', '{"skate"}'],
    ["type=rail", '"spot_types" @>', '{"rail"}'],
    ["difficulty=3", '"difficulty" =', 3],
    ["city=%20Kyiv%20", '"city" =', "Kyiv"],
  ])("applies %s independently", async (filter, condition, value) => {
    const response = await list(`${bbox}&${filter}`);

    expect(response.status).toBe(200);
    const [sql, params] = query.mock.calls[0];
    expect(sql).toContain(`and "spots".${condition} $6`);
    expect(params).toEqual(["published", 50, 51, 30, 31, value, 500]);
  });

  it("combines all filters with AND", async () => {
    const response = await list(
      `${bbox}&sport=bmx&type=rail&difficulty=3&city=Kyiv`,
    );

    expect(await response.json()).toEqual({
      data: [],
      meta: { truncated: false },
    });
    const [sql, params] = query.mock.calls[0];
    expect(sql).toContain(
      'and "spots"."sport_types" @> $6 and "spots"."spot_types" @> $7 and "spots"."difficulty" = $8 and "spots"."city" = $9',
    );
    expect(params).toEqual([
      "published",
      50,
      51,
      30,
      31,
      '{"bmx"}',
      '{"rail"}',
      3,
      "Kyiv",
      500,
    ]);
  });

  it.each([499, 500])(
    "reports whether %i markers reach the cap",
    async (count) => {
      query.mockResolvedValueOnce({
        rows: Array(count).fill(Object.values(marker)),
      });

      const response = await list(bbox);
      const { data, meta } = await response.json();

      expect(data).toHaveLength(count);
      expect(meta.truncated).toBe(count === 500);
    },
  );

  it.each([
    ["", "bbox"],
    ["bbox=90,-90,180,-180", "bbox"],
    [`${bbox}&city=Kyiv&city=Lviv`, "city"],
  ])("rejects '%s' before querying the database", async (params, field) => {
    const response = await list(params);

    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({
      error: { code: "VALIDATION_ERROR", details: [{ field }] },
    });
    expect(query).not.toHaveBeenCalled();
  });
});
