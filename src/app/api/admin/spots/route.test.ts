import { drizzle, type RemoteCallback } from "drizzle-orm/pg-proxy";
import postgres from "postgres";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as samples from "@/mocks/skate-spots";
import { GET, POST } from "./route";
import { DELETE, GET as getById, PATCH } from "./[id]/route";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  query: vi.fn<RemoteCallback>(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@clerk/nextjs/server", () => ({ auth: mocks.auth }));
vi.mock("@/server/db", () => ({ getDb: () => drizzle(mocks.query) }));

const listUrl = "http://localhost/api/admin/spots";
const viewportUrl = `${listUrl}?bbox=51,50,31,30`;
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
  sportTypes: ["skate"],
  spotTypes: ["rail"],
  difficulty: null,
  access: 4,
  runup: 3,
  landing: 2,
  status: "draft",
  createdBy: "user_admin",
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-02T00:00:00.000Z",
};

function saveSpot(method: "POST" | "PATCH", body: string) {
  if (method === "POST") return POST(new Request(listUrl, { method, body }));
  return PATCH(new Request(`${listUrl}/${spot.id}`, { method, body }), {
    params: Promise.resolve({ id: spot.id }),
  });
}

describe("admin spot API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("ADMIN_USER_ID", "user_admin");
    mocks.auth.mockResolvedValue({ userId: "user_admin" });
    mocks.query.mockResolvedValue({ rows: [] });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("denies writes before reading the body when the admin ID is unset", async () => {
    vi.stubEnv("ADMIN_USER_ID", undefined);
    const request = new Request(listUrl, { method: "POST", body: "{" });
    const response = await POST(request);

    expect(response.status).toBe(403);
    expect(await response.json()).toMatchObject({
      error: { code: "FORBIDDEN" },
    });
    expect(request.bodyUsed).toBe(false);
    expect(mocks.query).not.toHaveBeenCalled();
  });

  it.each([
    ["GET", getById],
    ["PATCH", PATCH],
    ["DELETE", DELETE],
  ] as const)(
    "rejects an invalid ID before reading input on %s",
    async (method, handler) => {
      const id = "not-a-uuid";
      const request = new Request(`${listUrl}/${id}`, {
        method,
        body: method === "PATCH" ? "{" : undefined,
      });
      const response = await handler(request, {
        params: Promise.resolve({ id }),
      });

      expect(response.status).toBe(400);
      expect(await response.json()).toEqual({
        error: {
          code: "VALIDATION_ERROR",
          message: "Invalid spot ID",
          details: [{ field: "id", message: "Must be a valid UUID" }],
        },
      });
      expect(request.bodyUsed).toBe(false);
      expect(mocks.query).not.toHaveBeenCalled();
    },
  );

  it.each(["POST", "PATCH"] as const)(
    "rejects malformed JSON on %s",
    async (method) => {
      const response = await saveSpot(method, '{"title":');
      expect(response.status).toBe(400);
      expect(await response.json()).toEqual({
        error: { code: "VALIDATION_ERROR", message: "Invalid JSON body" },
      });
      expect(mocks.query).not.toHaveBeenCalled();
    },
  );

  it.each([
    ["POST", { title: "Rail", latitude: 50, longitude: 30 }, "slug"],
    [
      "POST",
      { title: "Rail", slug: "rail", latitude: 91, longitude: 30 },
      "latitude",
    ],
    ["PATCH", {}, "_root"],
    ["PATCH", { title: "Rail", createdBy: "other-user" }, "_root"],
    ["PATCH", { sportTypes: ["skate", "unknown"] }, "sportTypes.1"],
  ] as const)(
    "rejects %s payload %j before querying",
    async (method, input, field) => {
      const response = await saveSpot(method, JSON.stringify(input));
      expect(response.status).toBe(400);
      expect(await response.json()).toMatchObject({
        error: {
          code: "VALIDATION_ERROR",
          message: "Invalid spot data",
          details: [{ field, message: expect.any(String) }],
        },
      });
      expect(mocks.query).not.toHaveBeenCalled();
    },
  );

  it("maps a failed publish constraint to a safe validation error", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const failure = Object.assign(new Error("private row contents"), {
      code: "23514",
      constraint_name: "spots_published_ratings",
    });
    Object.setPrototypeOf(failure, postgres.PostgresError.prototype);
    mocks.query.mockRejectedValueOnce(failure);

    const response = await saveSpot(
      "PATCH",
      JSON.stringify({ status: "published" }),
    );
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      error: {
        code: "VALIDATION_ERROR",
        message: "Published spots require all four ratings",
      },
    });
    expect(log).not.toHaveBeenCalled();
  });

  it("includes draft and archived samples only after the admin check", async () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("NEXT_PUBLIC_MOCK_SPOTS", undefined);
    const request = new Request(viewportUrl);
    mocks.auth.mockResolvedValueOnce({ userId: "user_other" });
    expect((await GET(request)).status).toBe(403);
    const { data, meta } = await (await GET(request)).json();
    expect(meta).toEqual({ truncated: false });
    expect(data).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ status: "draft" }),
        expect.objectContaining({ status: "published" }),
        expect.objectContaining({ status: "archived" }),
      ]),
    );
    expect(mocks.query).not.toHaveBeenCalled();
  });

  it("limits sample spots only when bounds are supplied", async () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("NEXT_PUBLIC_MOCK_SPOTS", undefined);
    const [sample] = samples.listSampleSpots({});
    const rows = Array.from({ length: 501 }, (_, i) => ({
      ...sample,
      id: String(i),
    }));
    vi.spyOn(samples, "listSampleSpots").mockReturnValue(rows);

    const viewport = await (await GET(new Request(viewportUrl))).json();
    expect(viewport.data).toEqual(rows.slice(0, 500));
    expect(viewport.meta).toEqual({ truncated: true });
    expect(await (await GET(new Request(listUrl))).json()).toEqual({
      data: rows,
    });
    expect(mocks.query).not.toHaveBeenCalled();
  });

  it.each([
    ["GET", getById],
    ["PATCH", PATCH],
    ["DELETE", DELETE],
  ] as const)(
    "returns 404 for a missing spot on %s",
    async (method, handler) => {
      const id = "62afdb30-96c8-4efb-8766-60ee0864f0ea";
      const request = new Request(`${listUrl}/${id}`, {
        method,
        body:
          method === "PATCH"
            ? JSON.stringify({ title: "Test Spot" })
            : undefined,
      });

      const response = await handler(request, {
        params: Promise.resolve({ id }),
      });

      expect(response.status).toBe(404);
      expect(await response.json()).toEqual({
        error: { code: "NOT_FOUND", message: "Spot not found" },
      });
    },
  );

  it("lists all statuses when no filters are given", async () => {
    const response = await GET(new Request(listUrl));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ data: [] });
    expect(mocks.query).toHaveBeenCalledOnce();
    const [query, parameters] = mocks.query.mock.calls[0];
    expect(query).toContain('"description"');
    expect(query).toContain('"created_by"');
    expect(query).not.toContain(" limit ");
    expect(query).not.toContain(" where ");
    expect(query).toContain('order by "spots"."updated_at" desc');
    expect(parameters).toEqual([]);
  });

  it("keeps full records and applies filters without bounds", async () => {
    const response = await GET(
      new Request(`${listUrl}?city=Kyiv&status=draft`),
    );

    expect(await response.json()).toEqual({ data: [] });
    const [query, parameters] = mocks.query.mock.calls[0];
    expect(query).toContain('"description"');
    expect(query).toContain(
      'where ("spots"."city" = $1 and "spots"."status" = $2)',
    );
    expect(query).not.toContain(" limit ");
    expect(parameters).toEqual(["Kyiv", "draft"]);
  });

  it("logs only the operation and safe context for a failed update", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.query.mockRejectedValueOnce(new Error("private SQL details"));
    const request = new Request(`${listUrl}/${spot.id}`, {
      method: "PATCH",
      headers: { cookie: "session=private" },
      body: JSON.stringify({ title: "Private draft" }),
    });

    const response = await PATCH(request, {
      params: Promise.resolve({ id: spot.id }),
    });

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({
      error: {
        code: "INTERNAL_ERROR",
        message: "An unexpected server error occurred",
      },
    });
    expect(log.mock.calls).toEqual([
      [
        "spot_update_failed",
        {
          actorId: "user_admin",
          spotId: spot.id,
          category: "database",
        },
      ],
    ]);
  });

  it("keeps auth exceptions out of logs and responses", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.auth.mockRejectedValueOnce(new Error("private Clerk credentials"));

    const response = await GET(new Request(listUrl));

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({
      error: {
        code: "INTERNAL_ERROR",
        message: "An unexpected server error occurred",
      },
    });
    expect(log.mock.calls).toEqual([
      ["admin_spot_list_failed", { category: "unexpected" }],
    ]);
    expect(mocks.query).not.toHaveBeenCalled();
  });

  it.each(["POST", "PATCH"] as const)(
    "normalizes the slug and reports conflicts on %s",
    async (method) => {
      const log = vi.spyOn(console, "error").mockImplementation(() => {});
      const conflict = Object.assign(new Error("duplicate slug"), {
        code: "23505",
        constraint_name: "spots_slug_unique",
      });
      Object.setPrototypeOf(conflict, postgres.PostgresError.prototype);
      mocks.query.mockRejectedValueOnce(conflict);
      const response = await saveSpot(
        method,
        JSON.stringify({
          title: "Test Spot",
          slug: " Café__Test Spot ",
          latitude: 50.45,
          longitude: 30.52,
        }),
      );

      expect(mocks.query.mock.calls[0][1]).toContain("cafe-test-spot");
      expect(response.status).toBe(409);
      expect(log).not.toHaveBeenCalled();
      expect(await response.json()).toMatchObject({
        error: {
          code: "CONFLICT",
          details: [{ field: "slug", message: "Slug is already in use" }],
        },
      });
    },
  );

  it("returns full spot records within bounds without narrowing results by status", async () => {
    mocks.query.mockResolvedValueOnce({ rows: [Object.values(spot)] });
    const response = await GET(new Request(viewportUrl));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      data: [spot],
      meta: { truncated: false },
    });
    const [query, parameters] = mocks.query.mock.calls[0];
    expect(query).toContain('"description"');
    expect(query).toContain('"created_by"');
    expect(query).toContain(
      'where ("spots"."latitude" between $1 and $2 and "spots"."longitude" between $3 and $4) order by',
    );
    expect(query).toContain(
      'order by "spots"."updated_at" desc, "spots"."id" limit $5',
    );
    expect(parameters).toEqual([50, 51, 30, 31, 500]);
  });

  it.each([499, 500])(
    "reports whether %i admin spots reach the cap",
    async (count) => {
      mocks.query.mockResolvedValueOnce({
        rows: Array(count).fill(Object.values(spot)),
      });
      const { data, meta } = await (await GET(new Request(viewportUrl))).json();
      expect(data).toHaveLength(count);
      expect(meta.truncated).toBe(count === 500);
    },
  );

  it("combines all filters and matches sports and types by array membership", async () => {
    const params = new URLSearchParams({
      bbox: "51,50,31,30",
      sport: "skate",
      type: "ledge",
      difficulty: "3",
      city: " Kyiv ",
      status: "archived",
    });
    const response = await GET(new Request(`${listUrl}?${params}`));

    expect(response.status).toBe(200);
    const [query, parameters] = mocks.query.mock.calls[0];
    const conditions = [
      '"spots"."latitude" between $1 and $2',
      '"spots"."longitude" between $3 and $4',
      '"spots"."sport_types" @> $5',
      '"spots"."spot_types" @> $6',
      '"spots"."difficulty" = $7',
      '"spots"."city" = $8',
      '"spots"."status" = $9',
    ];
    expect(query).toContain(`where (${conditions.join(" and ")}) order by`);
    expect(parameters).toEqual([
      50,
      51,
      30,
      31,
      '{"skate"}',
      '{"ledge"}',
      3,
      "Kyiv",
      "archived",
      500,
    ]);
  });

  it.each([
    ["bbox=51,50,31", "bbox"],
    ["bbox=51,,31,30", "bbox.1"],
    ["bbox=91,50,31,30", "bbox.0"],
    ["bbox=51,50,181,30", "bbox.2"],
    ["bbox=50,51,31,30", "bbox"],
    ["bbox=51,50,-170,170", "bbox"],
    ["sport=unsupported", "sport"],
    ["type=unsupported", "type"],
    ["difficulty=6", "difficulty"],
    ["difficulty=2.5", "difficulty"],
    ["city=%20", "city"],
    ["status=deleted", "status"],
    ["status=draft&status=archived", "status"],
  ])("rejects %s without querying the database", async (query, field) => {
    const response = await GET(new Request(`${listUrl}?${query}`));

    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({
      error: { code: "VALIDATION_ERROR", details: [{ field }] },
    });
    expect(mocks.query).not.toHaveBeenCalled();
  });

  it.each([
    [null, 401, "UNAUTHORIZED"],
    ["user_other", 403, "FORBIDDEN"],
  ])("denies user %s at each endpoint", async (userId, status, code) => {
    mocks.auth.mockResolvedValue({ userId });
    const id = "invalid-id";
    const context = { params: Promise.resolve({ id }) };
    const itemUrl = `${listUrl}/${id}`;
    const responses = await Promise.all([
      GET(new Request(`${listUrl}?bbox=invalid`)),
      POST(new Request(listUrl, { method: "POST" })),
      getById(new Request(itemUrl), context),
      PATCH(new Request(itemUrl, { method: "PATCH" }), context),
      DELETE(new Request(itemUrl, { method: "DELETE" }), context),
    ]);

    for (const response of responses) {
      expect(response.status).toBe(status);
      expect(await response.json()).toMatchObject({ error: { code } });
    }
    expect(mocks.query).not.toHaveBeenCalled();
  });
});
