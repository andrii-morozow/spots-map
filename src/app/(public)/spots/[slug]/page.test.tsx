import { fireEvent, render, screen, within } from "@testing-library/react";
import { drizzle, type RemoteCallback } from "drizzle-orm/pg-proxy";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { PublicSpot } from "@/features/spots/spot.types";
import SpotError from "./error";
import SpotNotFound from "./not-found";
import SpotPage from "./page";

const query = vi.hoisted(() => vi.fn<RemoteCallback>());

vi.mock("server-only", () => ({}));
vi.mock("@/server/db", () => ({ getDb: () => drizzle(query) }));
vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("Spot not found");
  },
}));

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
} satisfies PublicSpot;

const openSpot = (slug: string) =>
  SpotPage({ params: Promise.resolve({ slug }) });

describe("public spot details", () => {
  beforeEach(() => {
    query.mockReset().mockResolvedValue({ rows: [] });
  });

  afterEach(() => vi.unstubAllEnvs());

  it("opens published samples without querying the database and keeps private ones hidden", async () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("NEXT_PUBLIC_MOCK_SPOTS", undefined);
    render(await openSpot("berest"));
    expect(screen.getByRole("heading", { name: "Berest" })).toBeVisible();
    expect(screen.getByText("Kyiv, Ukraine")).toBeVisible();
    for (const slug of ["pechersk-rail", "lukianivka", "unknown"]) {
      await expect(openSpot(slug)).rejects.toThrow("Spot not found");
    }
    expect(query).not.toHaveBeenCalled();
  });

  it("loads a published spot directly and provides a way back to the map", async () => {
    query.mockResolvedValueOnce({
      rows: [[...Object.values(spot), null, null, null, null]],
    });
    render(await openSpot(spot.slug));

    expect(query).toHaveBeenCalledOnce();
    expect(query.mock.calls[0][1].slice(-2)).toEqual(["published", spot.slug]);
    expect(
      screen.getByRole("heading", { name: spot.title, level: 1 }),
    ).toBeVisible();
    expect(screen.getByText("Riverside Park, Kyiv, Ukraine")).toBeVisible();
    expect(screen.getByText(spot.description)).toBeVisible();
    expect(screen.getByText("BMX")).toBeVisible();
    expect(screen.getByText("rail")).toBeVisible();
    expect(screen.getByRole("region", { name: "Photos" })).toHaveTextContent(
      "No photos yet",
    );
    const ratings = within(screen.getByRole("region", { name: "Ratings" }));
    for (const [label, value] of [
      ["Difficulty", 3],
      ["Access", 5],
      ["Run-up", 4],
      ["Landing", 2],
    ] as const) {
      expect(ratings.getByText(label).nextElementSibling).toHaveTextContent(
        `${value} / 5`,
      );
    }
    expect(screen.getByRole("link", { name: "Back to map" })).toHaveAttribute(
      "href",
      "/",
    );
    expect(screen.getAllByRole("link")).toHaveLength(1);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("handles absent location labels and keeps image records out of the markup", async () => {
    const minimal = {
      ...spot,
      description: null,
      address: null,
      city: null,
      country: null,
      latitude: 0,
      longitude: 0,
      sportTypes: [],
      spotTypes: [],
    };
    query.mockResolvedValueOnce({
      rows: [
        [...Object.values(minimal), "image-id", "Image caption", 800, 600],
      ],
    });
    const { container } = render(await openSpot(spot.slug));
    expect(screen.getByText("0.000000, 0.000000")).toBeVisible();
    expect(screen.getAllByText("Not listed")).toHaveLength(2);
    expect(screen.getByRole("region", { name: "Photos" })).toHaveTextContent(
      "1 photo",
    );
    expect(container.innerHTML).not.toMatch(/image-id|Image caption/);
  });

  it.each(["", "Kyiv-Rail", "kyiv--rail", "kyiv/rail", " rail "])(
    "rejects a malformed slug %j before querying",
    async (slug) => {
      await expect(openSpot(slug)).rejects.toThrow("Spot not found");
      expect(query).not.toHaveBeenCalled();
    },
  );

  it.each(["unknown", "demo-kyiv-training-spot", "demo-kyiv-archived-spot"])(
    "uses the same 404 when %s has no published match",
    async (slug) => {
      await expect(openSpot(slug)).rejects.toThrow("Spot not found");
      const [sql, params] = query.mock.calls[0];
      expect(sql).toContain(
        'where ("spots"."status" = $5 and "spots"."slug" = $6)',
      );
      expect(params.slice(-2)).toEqual(["published", slug]);
      render(<SpotNotFound />);
      expect(
        screen.getByRole("heading", { name: "Spot not found" }),
      ).toBeVisible();
      expect(screen.getByRole("link", { name: "Back to map" })).toHaveAttribute(
        "href",
        "/",
      );
    },
  );

  it("lets database failures reach the retry screen", async () => {
    query.mockRejectedValueOnce(new Error("Database unavailable"));
    await expect(openSpot(spot.slug)).rejects.toThrow(/Failed query/);
    const retry = vi.fn();
    render(<SpotError retry={retry} />);
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(retry).toHaveBeenCalledOnce();
    expect(screen.getByRole("link", { name: "Back to map" })).toHaveAttribute(
      "href",
      "/",
    );
  });
});
