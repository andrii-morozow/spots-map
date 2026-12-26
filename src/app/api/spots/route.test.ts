import { drizzle, type RemoteCallback } from "drizzle-orm/pg-proxy";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as samples from "@/mocks/skate-spots";
import { GET } from "./route";
import { GET as getBySlug } from "./[slug]/route";

const query = vi.hoisted(() => vi.fn<RemoteCallback>());

vi.mock("server-only", () => ({}));
vi.mock("@/server/db", () => ({ getDb: () => drizzle(query) }));

const bbox = "bbox=51,50,31,30";
const spot = {
  id: "62afdb30-96c8-4efb-8766-60ee0864f0ea",
  title: "Kyiv rail",
  slug: "kyiv-rail",
  description: "Rail by the river",
  latitude: 50.45,
  longitude: 30.52,
  address: "Riverside Park",
  city: "Kyiv",
  country: "Ukraine",
  sportTypes: ["skate", "bmx"],
  spotTypes: ["rail"],
  difficulty: 3,
  access: 5,
  runup: 4,
  landing: 2,
};
const publishedRow = Object.values({
  ...spot,
  status: "published",
  createdBy: "user_admin",
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-02T00:00:00.000Z",
});

function list(params: string) {
  return GET(new Request(`http://localhost/api/spots?${params}`));
}

beforeEach(() => {
  query.mockReset().mockResolvedValue({ rows: [] });
});

describe("GET /api/spots", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("previews only published samples within the viewport without a database", async () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("NEXT_PUBLIC_MOCK_SPOTS", undefined);
    const { data, meta } = await (await list(bbox)).json();
    expect(meta).toEqual({ truncated: false });
    expect(data).toHaveLength(7);
    for (const spot of data) {
      expect(spot).toMatchObject({ city: "Kyiv", sportTypes: ["skate"] });
      expect(spot).not.toHaveProperty("status");
    }
    const berest = await list("bbox=50.46,50.459,30.419,30.418");
    expect(await berest.json()).toMatchObject({
      data: [
        {
          title: "Berest",
          spotTypes: ["skatepark"],
          description: samples.berest.description,
          address: null,
          country: "Ukraine",
          access: 5,
          runup: 5,
          landing: 5,
          thumbnailUrl: null,
        },
      ],
    });
    const lviv = await list("bbox=49.837,49.835,24.007,24.005");
    expect(await lviv.json()).toMatchObject({
      data: [{ city: "Lviv", title: "Bandera" }],
    });
    const odesa = await list("bbox=46.489,46.487,30.742,30.74");
    expect(await odesa.json()).toMatchObject({
      data: [{ city: "Odesa", title: "Premor" }],
    });
    expect(query).not.toHaveBeenCalled();
  });

  it("applies the preview cap after excluding unpublished spots", async () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("NEXT_PUBLIC_MOCK_SPOTS", undefined);
    const [sample] = samples.listSampleSpots({ status: "published" });
    vi.spyOn(samples, "listSampleSpots").mockReturnValueOnce([
      { ...sample, status: "draft" },
      ...Array.from({ length: 501 }, (_, i) => ({ ...sample, id: String(i) })),
    ]);

    const { data, meta } = await (await list(bbox)).json();
    expect(data).toHaveLength(500);
    expect(data[0].id).toBe("0");
    expect(data.at(-1).id).toBe("499");
    expect(data[0]).not.toHaveProperty("status");
    expect(meta).toEqual({ truncated: true });
    expect(query).not.toHaveBeenCalled();
  });

  it("uses the database when local samples are disabled", async () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("NEXT_PUBLIC_MOCK_SPOTS", "false");
    await list(bbox);
    expect(query).toHaveBeenCalledOnce();
  });

  it("uses the database in production even when samples are enabled", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("NEXT_PUBLIC_MOCK_SPOTS", "true");

    const response = await list(bbox);

    expect(await response.json()).toEqual({
      data: [],
      meta: { truncated: false },
    });
    expect(query).toHaveBeenCalledOnce();
  });

  it("returns full published spot data within bounds and keeps admin metadata private", async () => {
    query.mockResolvedValueOnce({ rows: [publishedRow] });

    const response = await list(`${bbox}&status=draft&status=archived`);

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      data: [{ ...spot, thumbnailUrl: null }],
      meta: { truncated: false },
    });
    expect(query).toHaveBeenCalledOnce();
    const [sql, params] = query.mock.calls[0];
    expect(sql).toContain('"description"');
    expect(sql).toContain('"address"');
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
        rows: Array(count).fill(publishedRow),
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

describe("GET /api/spots/[slug]", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  function detail(slug: string) {
    return getBySlug(new Request(`http://localhost/api/spots/${slug}`), {
      params: Promise.resolve({ slug }),
    });
  }

  it.each([
    "",
    "Kyiv-Rail",
    "kyiv--rail",
    "kyiv/rail",
    " rail ",
    "-rail",
    "rail-",
  ])("rejects malformed slug %j before querying", async (slug) => {
    const response = await detail(slug);

    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({
      error: {
        code: "VALIDATION_ERROR",
        message: "Invalid spot slug",
        details: [{ field: "slug" }],
      },
    });
    expect(query).not.toHaveBeenCalled();
  });

  it.each(["draft", "archived"] as const)(
    "hides %s samples from direct public lookup",
    async (status) => {
      vi.stubEnv("NODE_ENV", "development");
      vi.stubEnv("NEXT_PUBLIC_MOCK_SPOTS", undefined);
      const [sample] = samples.listSampleSpots({ status });

      const response = await detail(sample.slug);

      expect(response.status).toBe(404);
      expect(await response.json()).toEqual({
        error: { code: "NOT_FOUND", message: "Spot not found" },
      });
      expect(query).not.toHaveBeenCalled();
    },
  );

  it("looks up the exact published slug and returns 404 if there is no match", async () => {
    const response = await detail("demo-kyiv-training-spot");

    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({
      error: { code: "NOT_FOUND", message: "Spot not found" },
    });
    const [sql, params] = query.mock.calls[0];
    expect(sql).toContain(
      'where ("spots"."status" = $5 and "spots"."slug" = $6)',
    );
    expect(params.slice(4)).toEqual(["published", "demo-kyiv-training-spot"]);
  });

  it("returns one spot with only uploaded, processed and approved images in display order", async () => {
    const images = [
      { id: "image-2", alt: "The rail", width: 900, height: 600 },
      { id: "image-1", alt: null, width: null, height: null },
    ];
    query.mockResolvedValueOnce({
      rows: images.map((image) => [
        ...Object.values(spot),
        ...Object.values(image),
      ]),
    });

    const response = await detail(spot.slug);

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ data: { ...spot, images } });
    expect(query).toHaveBeenCalledOnce();
    const [sql, params] = query.mock.calls[0];
    const [selection] = sql.split(" from ");
    expect(selection).not.toMatch(/bucket|key|status|created_|updated_/);
    const conditions = [
      '"spot_images"."spot_id" = "spots"."id"',
      '"spot_images"."upload_status" = $1',
      '"spot_images"."processing_status" in ($2, $3)',
      '"spot_images"."moderation_status" = $4',
    ];
    expect(sql).toContain(
      `left join "spot_images" on (${conditions.join(" and ")})`,
    );
    expect(params.slice(0, 4)).toEqual([
      "uploaded",
      "not_required",
      "ready",
      "approved",
    ]);
    expect(sql).toContain(
      'order by "spot_images"."sort_order", "spot_images"."created_at", "spot_images"."id"',
    );
  });

  it("keeps a published spot when no images qualify", async () => {
    query.mockResolvedValueOnce({
      rows: [[...Object.values(spot), null, null, null, null]],
    });

    const response = await detail(spot.slug);

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ data: { ...spot, images: [] } });
  });

  it("does not expose database failures", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    query.mockRejectedValueOnce(new Error("private database error"));

    const response = await detail(spot.slug);

    expect(response.status).toBe(500);
    expect(log.mock.calls).toEqual([
      ["public_spot_get_failed", { category: "database" }],
    ]);
    expect(await response.json()).toEqual({
      error: {
        code: "INTERNAL_ERROR",
        message: "An unexpected server error occurred",
      },
    });
  });
});
