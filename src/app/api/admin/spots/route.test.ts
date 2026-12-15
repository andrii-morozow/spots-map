import { drizzle, type RemoteCallback } from "drizzle-orm/pg-proxy";
import postgres from "postgres";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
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

describe("admin spot API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("ADMIN_USER_ID", "user_admin");
    mocks.auth.mockResolvedValue({ userId: "user_admin" });
    mocks.query.mockResolvedValue({ rows: [] });
  });

  afterEach(() => vi.unstubAllEnvs());

  it("includes draft and archived samples only after the admin check", async () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("NEXT_PUBLIC_MOCK_SPOTS", undefined);
    const request = new Request(`${listUrl}?bbox=51,50,31,30`);
    mocks.auth.mockResolvedValueOnce({ userId: "user_other" });
    expect((await GET(request)).status).toBe(403);
    const { data } = await (await GET(request)).json();
    expect(data).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ status: "draft" }),
        expect.objectContaining({ status: "published" }),
        expect.objectContaining({ status: "archived" }),
      ]),
    );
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
    expect(query).not.toContain(" where ");
    expect(query).toContain('order by "spots"."updated_at" desc');
    expect(parameters).toEqual([]);
  });

  it.each(["POST", "PATCH"])(
    "normalizes the slug and reports conflicts on %s",
    async (method) => {
      const conflict = Object.assign(new Error("duplicate slug"), {
        code: "23505",
        constraint_name: "spots_slug_unique",
      });
      Object.setPrototypeOf(conflict, postgres.PostgresError.prototype);
      mocks.query.mockRejectedValueOnce(conflict);
      const id = "62afdb30-96c8-4efb-8766-60ee0864f0ea";
      const url = method === "POST" ? listUrl : `${listUrl}/${id}`;
      const request = new Request(url, {
        method,
        body: JSON.stringify({
          title: "Test Spot",
          slug: " Café__Test Spot ",
          latitude: 50.45,
          longitude: 30.52,
        }),
      });

      const response =
        method === "POST"
          ? await POST(request)
          : await PATCH(request, { params: Promise.resolve({ id }) });

      expect(mocks.query.mock.calls[0][1]).toContain("cafe-test-spot");
      expect(response.status).toBe(409);
      expect(await response.json()).toMatchObject({
        error: {
          code: "CONFLICT",
          details: [{ field: "slug", message: "Slug is already in use" }],
        },
      });
    },
  );

  it("applies bounds without narrowing results by status", async () => {
    const response = await GET(new Request(`${listUrl}?bbox=51,50,31,30`));

    expect(response.status).toBe(200);
    const [query, parameters] = mocks.query.mock.calls[0];
    expect(query).toContain(
      'where ("spots"."latitude" between $1 and $2 and "spots"."longitude" between $3 and $4) order by',
    );
    expect(parameters).toEqual([50, 51, 30, 31]);
  });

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
