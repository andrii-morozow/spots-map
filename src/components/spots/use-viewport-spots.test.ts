import { act, renderHook } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { useViewportSpots } from "./use-viewport-spots";

const bounds = { north: 57, south: 50, east: 37, west: 30 };

afterEach(() => {
  vi.unstubAllGlobals();
});

it("loads all admin statuses beyond the public viewport limit", async () => {
  const data = [
    { status: "draft" },
    { status: "published" },
    { status: "archived" },
  ];
  const request = vi
    .fn<typeof fetch>()
    .mockResolvedValue(Response.json({ data }));
  vi.stubGlobal("fetch", request);
  const { result } = renderHook(() => useViewportSpots("admin"));
  const { signal } = new AbortController();

  await act(async () => {
    await result.current.onViewportChange({ ...bounds, signal });
  });

  expect(request).toHaveBeenCalledWith("/api/admin/spots/?bbox=57,50,37,30", {
    signal,
  });
  expect(result.current.results).toEqual({
    state: "ready",
    spots: data,
    truncated: false,
  });
});

it("reports denied admin access without retrying against the public API", async () => {
  const request = vi
    .fn<typeof fetch>()
    .mockResolvedValue(new Response(null, { status: 403 }));
  vi.stubGlobal("fetch", request);
  const { result } = renderHook(() => useViewportSpots("admin"));
  const { signal } = new AbortController();

  await act(async () => {
    await result.current.onViewportChange({ ...bounds, signal });
  });

  expect(request).toHaveBeenCalledTimes(1);
  expect(result.current.results).toMatchObject({ state: "error", spots: [] });
});
