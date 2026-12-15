import { act, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Home from "./page";

const map = vi.hoisted(() => ({
  events: new EventTarget(),
  bounds: [51, 50, 31, 30],
  created: vi.fn(),
}));

vi.mock("@clerk/nextjs", () => ({
  useUser: () => ({ isLoaded: true, isSignedIn: false }),
  SignInButton: ({ children }: { children: ReactNode }) => children,
}));

vi.mock("maplibre-gl", () => ({
  setWorkerUrl: vi.fn(),
  NavigationControl: class {},
  Map: class {
    constructor() {
      map.created();
    }
    isMoving = () => false;
    addControl = vi.fn();
    remove = vi.fn();
    getBounds() {
      const [north, south, east, west] = map.bounds;
      return {
        getNorth: () => north,
        getSouth: () => south,
        getEast: () => east,
        getWest: () => west,
      };
    }
    on(name: string, handler: EventListener) {
      map.events.addEventListener(name, handler);
      return { unsubscribe: () => this.off(name, handler) };
    }
    once(name: string, handler: EventListener) {
      map.events.addEventListener(name, handler, { once: true });
    }
    off(name: string, handler: EventListener) {
      map.events.removeEventListener(name, handler);
    }
  },
}));

const request = vi.fn<typeof fetch>();
const spots = (title?: string, truncated = false) =>
  Response.json({
    data: title
      ? [
          {
            id: "1",
            title,
            slug: "kyiv-rail",
            city: "Kyiv",
            difficulty: 3,
            sportTypes: ["skate"],
            spotTypes: ["rail"],
          },
        ]
      : [],
    meta: { truncated },
  });

function emit(name: string) {
  act(() => {
    map.events.dispatchEvent(new Event(name));
  });
}

describe("public explorer", () => {
  beforeEach(() => {
    map.created.mockClear();
    map.bounds = [51, 50, 31, 30];
    vi.stubGlobal("fetch", request.mockReset());
  });

  afterEach(() => vi.unstubAllGlobals());

  async function openMap() {
    const view = render(<Home />);
    await waitFor(() => expect(map.created).toHaveBeenCalledOnce());
    expect(request).not.toHaveBeenCalled();
    emit("load");
    return view;
  }

  it("loads the public bbox once, cancels on movement and ignores a late response", async () => {
    const first = Promise.withResolvers<Response>();
    request
      .mockReturnValueOnce(first.promise)
      .mockResolvedValueOnce(spots("New rail"));
    const view = await openMap();
    expect(screen.getByRole("button", { name: "Sign in" })).toBeVisible();
    expect(screen.getByRole("status")).toHaveTextContent("Loading spots");
    expect(request).toHaveBeenCalledExactlyOnceWith(
      "/api/spots/?bbox=51,50,31,30",
      {
        signal: expect.any(AbortSignal),
      },
    );

    emit("movestart");
    expect(request.mock.calls[0][1]?.signal?.aborted).toBe(true);
    map.bounds = [50.5, 50, 31, 30.25];
    emit("moveend");
    expect(request.mock.calls[1][0]).toBe("/api/spots/?bbox=50.5,50,31,30.25");
    expect(await screen.findByText("New rail")).toBeVisible();
    await act(async () => first.resolve(spots("Old rail")));
    expect(screen.queryByText("Old rail")).not.toBeInTheDocument();
    expect(screen.getByText("New rail")).toBeVisible();
    expect(map.created).toHaveBeenCalledOnce();

    view.unmount();
    expect(request.mock.calls[1][1]?.signal?.aborted).toBe(true);
    emit("moveend");
    expect(request).toHaveBeenCalledTimes(2);
  });

  it("skips invalid or oversized bounds and keeps truncated results visible", async () => {
    request.mockResolvedValueOnce(spots("Kyiv rail", true));
    map.bounds = [56, 50, 31, 30];
    await openMap();
    expect(screen.getByText(/Zoom in or move/)).toBeVisible();
    map.bounds = [51, 50, 35.01, 30];
    emit("moveend");
    map.bounds = [51, 50, -179, 179];
    emit("moveend");
    expect(request).not.toHaveBeenCalled();

    map.bounds = [55, 50, 35, 30];
    emit("moveend");
    expect(await screen.findByText("Kyiv rail")).toBeVisible();
    expect(screen.getByRole("status")).toHaveTextContent("Zoom in");
    expect(request).toHaveBeenCalledOnce();
  });

  it("recovers from a failed request on the next move and shows empty results", async () => {
    request
      .mockResolvedValueOnce(new Response(null, { status: 500 }))
      .mockResolvedValueOnce(spots());
    await openMap();
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Spots could not be loaded",
    );
    emit("moveend");
    expect(await screen.findByText("No spots found.")).toBeVisible();
  });

  it("ends sidebar loading if the map fails to start", async () => {
    render(<Home />);
    await waitFor(() => expect(map.created).toHaveBeenCalledOnce());
    emit("error");
    expect(screen.getByRole("alert")).toHaveTextContent("map is unavailable");
    expect(request).not.toHaveBeenCalled();
  });
});
