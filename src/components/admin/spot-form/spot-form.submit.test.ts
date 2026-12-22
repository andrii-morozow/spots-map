import { afterEach, expect, it, vi } from "vitest";
import { spotCreateSchema } from "@/features/spots/spot.schemas";
import { persistSpot } from "./spot-form.submit";

const input = spotCreateSchema.parse({
  title: "River plaza",
  slug: "river-plaza",
  latitude: 50,
  longitude: 30,
});

afterEach(() => vi.unstubAllGlobals());

it("does not retry or display a network exception", async () => {
  const request = vi.fn().mockRejectedValue(new TypeError("private URL"));
  vi.stubGlobal("fetch", request);
  expect(await persistSpot(input)).toEqual({
    error:
      "We couldn't confirm the save. Check your connection and the spot list before trying again.",
  });
  expect(request).toHaveBeenCalledOnce();
});

it.each(["<html>Bad gateway</html>", '{"data":{"id":"invalid"}}'])(
  "treats a malformed success response as an unconfirmed save (%s)",
  async (body) => {
    vi.stubGlobal("fetch", async () => new Response(body));
    expect(await persistSpot(input)).toEqual({
      error:
        "We couldn't confirm the save. Check the spot list before trying again.",
    });
  },
);

it.each([
  [
    409,
    { code: "CONFLICT", message: "Slug is already in use" },
    "This slug is already in use. Choose a different slug.",
  ],
  [
    400,
    {
      code: "VALIDATION_ERROR",
      message: "Published spots require all four ratings",
    },
    "Add all four ratings before publishing.",
  ],
  [
    400,
    {
      code: "VALIDATION_ERROR",
      message: "Invalid spot data",
      details: [{ field: "slug" }],
    },
    "Enter a slug using letters a–z or numbers.",
  ],
  [
    500,
    { code: "INTERNAL_ERROR", message: "private SQL details" },
    "The spot could not be saved. Please try again later.",
  ],
])("uses a safe message for %i responses", async (status, error, message) => {
  vi.stubGlobal("fetch", async () => Response.json({ error }, { status }));
  expect(await persistSpot(input)).toEqual({ error: message });
});
