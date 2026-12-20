import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { useViewportSpots } from "./use-viewport-spots";

const viewport = {
  type: "bounds",
  bounds: { north: 51, south: 50, east: 31, west: 30 },
} as const;
const request = vi.fn<typeof fetch>();

beforeEach(() => {
  vi.stubGlobal("fetch", request.mockReset());
});

afterEach(() => {
  vi.unstubAllGlobals();
});

it("loads all admin statuses beyond the public viewport limit", async () => {
  const data = [
    { status: "draft" },
    { status: "published" },
    { status: "archived" },
  ];
  request.mockResolvedValueOnce(Response.json({ data }));
  const { result } = renderHook(() => useViewportSpots("admin"));

  await act(async () => {
    await result.current.onViewportChange({
      type: "bounds",
      bounds: { north: 57, south: 50, east: 37, west: 30 },
    });
  });

  expect(request).toHaveBeenCalledWith("/api/admin/spots/?bbox=57,50,37,30", {
    signal: expect.any(AbortSignal),
  });
  expect(result.current.results).toEqual({
    state: "ready",
    spots: data,
    truncated: false,
  });
});

it("reports denied admin access without retrying against the public API", async () => {
  request.mockResolvedValueOnce(new Response(null, { status: 403 }));
  const { result } = renderHook(() => useViewportSpots("admin"));

  await act(async () => {
    await result.current.onViewportChange(viewport);
  });

  expect(request).toHaveBeenCalledTimes(1);
  expect(result.current.results).toMatchObject({ state: "error", spots: [] });
});

it("cancels the previous request on new bounds and ignores late errors", async () => {
  const slow = Promise.withResolvers<Response>();
  const data = [{ id: "latest" }];
  request
    .mockReturnValueOnce(slow.promise)
    .mockResolvedValueOnce(Response.json({ data }));
  const { result } = renderHook(() => useViewportSpots("public"));

  act(() => {
    void result.current.onViewportChange(viewport);
  });
  await act(async () => {
    await result.current.onViewportChange({
      type: "bounds",
      bounds: { ...viewport.bounds, east: 32 },
    });
  });
  expect(request.mock.calls[0][1]?.signal?.aborted).toBe(true);
  await act(async () => slow.reject(new Error("Late failure")));
  expect(result.current.results).toMatchObject({ state: "ready", spots: data });
});

it("replaces an in-flight admin request on refresh and ignores its late success", async () => {
  const slow = Promise.withResolvers<Response>();
  const data = [{ id: "rail", status: "archived" }];
  request
    .mockReturnValueOnce(slow.promise)
    .mockResolvedValueOnce(Response.json({ data }));
  const { result } = renderHook(() => useViewportSpots("admin"));

  await act(async () => {
    void result.current.onViewportChange(viewport);
    result.current.refresh();
  });
  expect(request).toHaveBeenCalledTimes(2);
  expect(request.mock.calls[1][0]).toBe(request.mock.calls[0][0]);
  expect(request.mock.calls[0][1]?.signal?.aborted).toBe(true);
  expect(request.mock.calls[1][1]?.signal?.aborted).toBe(false);
  await act(async () => slow.resolve(Response.json({ data: [] })));
  expect(result.current.results).toMatchObject({ state: "ready", spots: data });
});

it.each([
  { event: { type: "moving" }, state: "loading" },
  { event: { type: "error" }, state: "error" },
  {
    event: { type: "bounds", bounds: { ...viewport.bounds, north: 60 } },
    state: "empty",
  },
] as const)(
  "discards the previous viewport on $event.type until valid bounds arrive",
  async ({ event, state }) => {
    const slow = Promise.withResolvers<Response>();
    const data = [{ id: "current" }];
    request
      .mockReturnValueOnce(slow.promise)
      .mockResolvedValueOnce(Response.json({ data }));
    const { result } = renderHook(() => useViewportSpots("public"));

    await act(async () => {
      void result.current.onViewportChange(viewport);
      await result.current.onViewportChange(event);
      result.current.refresh();
    });
    expect(request).toHaveBeenCalledOnce();
    expect(request.mock.calls[0][1]?.signal?.aborted).toBe(true);
    await act(async () =>
      slow.resolve(Response.json({ data: [{ id: "stale" }] })),
    );
    expect(result.current.results).toMatchObject({ state, spots: [] });

    await act(() => result.current.onViewportChange(viewport));
    expect(request).toHaveBeenCalledTimes(2);
    expect(result.current.results).toMatchObject({
      state: "ready",
      spots: data,
    });
  },
);

it("aborts pending work on unmount and ignores a late refresh", () => {
  request.mockReturnValueOnce(Promise.withResolvers<Response>().promise);
  const { result, unmount } = renderHook(() => useViewportSpots("admin"));
  const { onViewportChange, refresh } = result.current;
  act(() => {
    void onViewportChange(viewport);
  });
  unmount();
  expect(request.mock.calls[0][1]?.signal?.aborted).toBe(true);
  refresh();
  expect(request).toHaveBeenCalledOnce();
});
