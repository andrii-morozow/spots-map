import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { PublicSpotMarker } from "@/features/spots/spot.types";
import Home from "./page";

const map = vi.hoisted(() => ({
  events: new EventTarget(),
  bounds: [51, 50, 31, 30],
  created: vi.fn(),
  addSource: vi.fn(),
  addLayer: vi.fn(),
  setData: vi.fn(),
  setFeatureState: vi.fn(),
  removeFeatureState: vi.fn(),
}));

const session = vi.hoisted(() => ({
  isLoaded: true,
  isSignedIn: false,
  menuReady: false,
}));

vi.mock("@clerk/nextjs", () => ({
  useUser: () => session,
  UserButton: ({ fallback }: { fallback: ReactNode }) =>
    session.menuReady ? <button aria-label="Account menu" /> : fallback,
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
    addLayer = map.addLayer;
    addSource = map.addSource;
    setFeatureState = map.setFeatureState;
    removeFeatureState = map.removeFeatureState;
    getSource = (id: string) =>
      map.addSource.mock.calls.some(([name]) => name === id)
        ? { setData: map.setData }
        : undefined;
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
    on(name: string, ...args: [EventListener] | [string, EventListener]) {
      const handler = args.length === 2 ? args[1] : args[0];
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
const rail = {
  id: "1",
  title: "Kyiv rail",
  slug: "kyiv-rail",
  longitude: 30.52,
  latitude: 50.45,
  description: "Rail by the river",
  address: null,
  city: "Kyiv",
  country: "Ukraine",
  difficulty: 3,
  access: 5,
  runup: 4,
  landing: 2,
  sportTypes: ["skate"],
  spotTypes: ["rail"],
  thumbnailUrl: null,
} satisfies PublicSpotMarker;
const spots = (title?: string, truncated = false) =>
  Response.json({
    data: title ? [{ ...rail, title }] : [],
    meta: { truncated },
  });

function emit(name: string, spotId?: string) {
  act(() => {
    const event = new Event(name);
    if (spotId)
      Object.assign(event, { features: [{ properties: { id: spotId } }] });
    map.events.dispatchEvent(event);
  });
}

describe("public explorer", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    session.isLoaded = true;
    session.isSignedIn = false;
    session.menuReady = false;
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

  it("starts on the map and preserves the list and viewport across mobile switches", async () => {
    request.mockResolvedValueOnce(spots(rail.title));
    await openMap();
    const card = await screen.findByText(rail.title);
    const mapButton = screen.getByRole("button", {
      name: "Map",
      pressed: true,
    });
    const listButton = screen.getByRole("button", {
      name: "List",
      pressed: false,
    });

    fireEvent.click(listButton);
    expect(mapButton).toHaveAttribute("aria-pressed", "false");
    expect(listButton).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(mapButton);
    fireEvent.click(listButton);
    emit("movestart");
    emit("moveend");
    emit("moveend");

    expect(screen.getByText(rail.title)).toBe(card);
    expect(screen.getByRole("status")).not.toHaveTextContent("Refreshing");
    expect(map.setData).not.toHaveBeenCalled();
    expect(map.created).toHaveBeenCalledOnce();
    expect(request).toHaveBeenCalledOnce();
  });

  it("shows an account skeleton until the session and Clerk menu are ready", () => {
    session.isLoaded = false;
    const { rerender } = render(<Home />);
    const header = screen
      .getByRole("heading", { name: "Spots" })
      .closest("header")!;
    const skeleton = () => header.querySelector('[data-slot="skeleton"]');
    expect(skeleton()).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "Sign in" }),
    ).not.toBeInTheDocument();

    session.isLoaded = true;
    session.isSignedIn = true;
    rerender(<Home />);
    expect(screen.getByRole("link", { name: "Admin" })).toBeVisible();
    expect(skeleton()).toBeVisible();

    session.menuReady = true;
    rerender(<Home />);
    expect(screen.getByRole("button", { name: "Account menu" })).toBeVisible();
    expect(skeleton()).not.toBeInTheDocument();
  });

  it("synchronizes hover and focus without updating the marker source or viewport", async () => {
    const ledge = {
      ...rail,
      id: "sample-ledge",
      title: "Ledge",
      slug: "ledge",
      longitude: 30.55,
    };
    request.mockResolvedValueOnce(Response.json({ data: [rail, ledge] }));
    await openMap();
    const link = await screen.findByRole("link", { name: rail.title });
    const [first, second] = screen.getAllByRole("listitem");
    const marker = { source: "spot-markers", id: rail.id };

    fireEvent.mouseEnter(first);
    expect(map.setFeatureState).toHaveBeenCalledWith(marker, { hover: true });
    fireEvent.mouseLeave(first);
    expect(map.removeFeatureState).toHaveBeenCalledWith(marker, "hover");
    expect(first).not.toHaveAttribute("data-highlighted");

    act(() => link.focus());
    expect(map.setFeatureState).toHaveBeenCalledTimes(2);
    emit("mousemove", ledge.id);
    expect(second).toHaveAttribute("data-highlighted");
    expect(first).not.toHaveAttribute("data-highlighted");
    expect(map.setFeatureState).toHaveBeenLastCalledWith(
      { ...marker, id: ledge.id },
      { hover: true },
    );
    emit("mousemove", ledge.id);
    expect(map.setFeatureState).toHaveBeenCalledTimes(3);
    emit("mouseleave");
    expect(second).not.toHaveAttribute("data-highlighted");
    expect(first).toHaveAttribute("data-highlighted");
    act(() => link.blur());
    expect(first).not.toHaveAttribute("data-highlighted");
    expect(map.removeFeatureState).toHaveBeenLastCalledWith(marker, "hover");
    expect(map.created).toHaveBeenCalledOnce();
    expect(map.addLayer).toHaveBeenCalledOnce();
    expect(map.setData).not.toHaveBeenCalled();
    expect(request).toHaveBeenCalledOnce();
  });

  it("reuses one circle layer and clears hover when a spot leaves the results", async () => {
    request
      .mockResolvedValueOnce(spots("Kyiv rail"))
      .mockResolvedValueOnce(spots())
      .mockResolvedValueOnce(spots("Kyiv rail"));
    await openMap();
    expect(await screen.findByText("Kyiv rail")).toBeVisible();
    expect(map.addSource).toHaveBeenCalledWith("spot-markers", {
      type: "geojson",
      promoteId: "id",
      data: {
        type: "FeatureCollection",
        features: [
          {
            type: "Feature",
            geometry: { type: "Point", coordinates: [30.52, 50.45] },
            properties: { id: "1" },
          },
        ],
      },
    });
    expect(map.addLayer).toHaveBeenCalledWith(
      expect.objectContaining({ type: "circle", source: "spot-markers" }),
    );

    emit("mousemove", "1");
    expect(screen.getByRole("listitem")).toHaveAttribute("data-highlighted");
    emit("movestart");
    map.bounds = [52, 51, 31, 30];
    emit("moveend");
    expect(await screen.findByText("No spots found.")).toBeVisible();
    expect(screen.getByRole("status")).toHaveTextContent("0 spots loaded");
    expect(map.removeFeatureState).toHaveBeenCalledWith(
      { source: "spot-markers", id: "1" },
      "hover",
    );
    expect(map.setData).toHaveBeenLastCalledWith({
      type: "FeatureCollection",
      features: [],
    });

    emit("movestart");
    map.bounds = [51, 50, 31, 30];
    emit("moveend");
    expect(await screen.findByText("Kyiv rail")).toBeVisible();
    expect(screen.getByRole("listitem")).not.toHaveAttribute(
      "data-highlighted",
    );
    await waitFor(() =>
      expect(map.setData).toHaveBeenLastCalledWith(
        map.addSource.mock.calls[0][1].data,
      ),
    );
    expect(map.addSource).toHaveBeenCalledOnce();
    expect(map.addLayer).toHaveBeenCalledOnce();
    expect(request).toHaveBeenCalledTimes(3);
  });

  it("keeps cards and markers until the latest viewport finishes refreshing", async () => {
    const slow = Promise.withResolvers<Response>();
    const latest = Promise.withResolvers<Response>();
    request
      .mockResolvedValueOnce(spots("Kyiv rail"))
      .mockReturnValueOnce(slow.promise)
      .mockReturnValueOnce(latest.promise);
    await openMap();
    const card = await screen.findByText("Kyiv rail");
    expect(screen.getByRole("status")).toHaveTextContent("1 spot loaded");

    emit("movestart");
    map.bounds = [52, 51, 31, 30];
    emit("moveend");
    expect(screen.getByRole("status")).toHaveTextContent("Refreshing");
    expect(screen.getByText("Kyiv rail")).toBe(card);
    expect(map.setData).not.toHaveBeenCalled();

    emit("movestart");
    map.bounds = [53, 52, 31, 30];
    emit("moveend");
    await act(async () => slow.resolve(spots("Stale rail")));
    expect(screen.getByText("Kyiv rail")).toBe(card);
    expect(screen.getByRole("status")).toHaveTextContent("Refreshing");
    expect(map.setData).not.toHaveBeenCalled();

    await act(async () => latest.resolve(spots("New rail")));
    expect(screen.getByText("New rail")).toBeVisible();
    expect(screen.queryByText("Kyiv rail")).not.toBeInTheDocument();
    expect(screen.getByRole("status")).not.toHaveTextContent("Refreshing");
    expect(map.setData).toHaveBeenCalledOnce();
    expect(request).toHaveBeenCalledTimes(3);
  });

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

  it("clears the previous cards and markers when a refresh fails", async () => {
    request
      .mockResolvedValueOnce(spots("Kyiv rail"))
      .mockResolvedValueOnce(new Response(null, { status: 500 }));
    await openMap();
    expect(await screen.findByText("Kyiv rail")).toBeVisible();

    emit("movestart");
    map.bounds = [52, 51, 31, 30];
    emit("moveend");
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Spots could not be loaded",
    );
    expect(screen.queryByText("Kyiv rail")).not.toBeInTheDocument();
    expect(screen.queryByText(/Refreshing/)).not.toBeInTheDocument();
    expect(map.setData).toHaveBeenCalledWith({
      type: "FeatureCollection",
      features: [],
    });
  });

  it("ends sidebar loading if the map fails to start", async () => {
    render(<Home />);
    await waitFor(() => expect(map.created).toHaveBeenCalledOnce());
    emit("error");
    expect(screen.getByRole("alert")).toHaveTextContent("map is unavailable");
    expect(request).not.toHaveBeenCalled();
  });
});
