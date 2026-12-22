import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { Map, setWorkerUrl } from "maplibre-gl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SpotsExplorer } from "@/components/spots/SpotsExplorer";
import { SpotsList } from "@/components/spots/spots-list/SpotsList";
import type { AdminSpotMarker, PopupSpot } from "@/features/spots/spot.types";
import { SpotsMap } from "./SpotsMap";

const map = vi.hoisted(() => ({
  addControl: vi.fn(),
  setCenter: vi.fn(),
  addSource: vi.fn(),
  addLayer: vi.fn(),
  getSource: vi.fn(),
  setFeatureState: vi.fn(),
  removeFeatureState: vi.fn(),
  on: vi.fn().mockReturnValue({ unsubscribe: vi.fn() }),
  once: vi.fn(),
  off: vi.fn(),
  remove: vi.fn(),
}));

const pin = vi.hoisted(() => ({
  on: vi.fn().mockReturnValue({ unsubscribe: vi.fn() }),
  setLngLat: vi.fn(),
  addTo: vi.fn(),
  remove: vi.fn(),
}));

const popup = vi.hoisted(() => ({
  setLngLat: vi.fn().mockReturnThis(),
  setDOMContent: vi.fn().mockReturnThis(),
  addTo: vi.fn().mockReturnThis(),
  once: vi.fn(),
  remove: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
}));

vi.mock("maplibre-gl", () => ({
  Marker: class {
    constructor() {
      return pin;
    }
  },
  Popup: class {
    constructor() {
      return popup;
    }
  },
  Map: vi.fn(function () {
    return map;
  }),
  NavigationControl: class {},
  setWorkerUrl: vi.fn(),
}));

describe("SpotsMap", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    map.getSource.mockImplementation(() =>
      map.addSource.mock.calls.length ? { setData: vi.fn() } : undefined,
    );
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it.each(["public", "admin"] as const)(
    "switches from a %s popup to a saved pin and restores marker clicks on the same map",
    async (mode) => {
      const spot = {
        id: "123",
        slug: "rail",
        title: "Rail",
        city: "Kyiv",
        latitude: 50.45,
        longitude: 30.52,
        difficulty: 3,
      } satisfies PopupSpot;
      const spots = [spot];
      const props = { mode, spots };
      const picker = { value: spot, onChange: vi.fn() };
      const { rerender } = render(<SpotsMap {...props} />);
      await waitFor(() => expect(map.once).toHaveBeenCalledOnce());
      act(() => map.once.mock.calls[0][1]());
      const select = async () => {
        const click = map.on.mock.calls.findLast(
          ([event]) => event === "click",
        )!;
        expect(click[1]).toBe("spot-markers");
        await act(async () =>
          click[2]({ features: [{ properties: { id: spot.id } }] }),
        );
      };
      await select();
      expect(popup.addTo).toHaveBeenCalledOnce();

      const stopPicking = vi.fn();
      map.on.mockReturnValueOnce({ unsubscribe: stopPicking });
      rerender(<SpotsMap {...props} locationPicker={picker} />);
      await waitFor(() => expect(pin.addTo).toHaveBeenCalledWith(map));
      expect(map.setCenter).toHaveBeenCalledWith([30.52, 50.45]);
      expect(popup.remove).toHaveBeenCalledOnce();
      const [event, click] = map.on.mock.lastCall!;
      expect(event).toBe("click");
      click({ lngLat: { wrap: () => ({ lat: 51, lng: 32 }) } });
      expect(picker.onChange).toHaveBeenCalledWith({
        latitude: 51,
        longitude: 32,
      });

      rerender(<SpotsMap {...props} />);
      expect(stopPicking).toHaveBeenCalledOnce();
      expect(pin.remove).toHaveBeenCalledOnce();
      await select();
      expect(popup.addTo).toHaveBeenCalledTimes(2);
      expect(Map).toHaveBeenCalledOnce();
    },
  );

  it.each(["public", "admin"] as const)(
    "selects and reveals a %s row on each marker click and keeps selection across refreshes",
    async (mode) => {
      vi.stubEnv("NODE_ENV", "development");
      vi.stubEnv("NEXT_PUBLIC_MOCK_SPOTS", undefined);
      const request = vi.fn();
      vi.stubGlobal("fetch", request);
      const rail = {
        id: "sample-rail",
        slug: "rail",
        title: "Rail",
        city: "Kyiv",
        latitude: 50.45,
        longitude: 30.52,
        difficulty: 3,
        spotTypes: [],
        sportTypes: [],
        status: "published",
      } satisfies AdminSpotMarker;
      const ledge = {
        ...rail,
        id: "sample-ledge",
        slug: "ledge",
        title: "Ledge",
      };
      const explorer = (spots: (typeof rail)[]) => (
        <SpotsExplorer
          mode={mode}
          spots={spots}
          sidebar={
            mode === "admin" ? (
              <SpotsList mode="admin" spots={spots} />
            ) : (
              <SpotsList mode="public" spots={spots} />
            )
          }
        />
      );
      const { rerender } = render(explorer([rail, ledge]));
      await waitFor(() => expect(map.once).toHaveBeenCalledOnce());
      act(() => map.once.mock.calls[0][1]());
      const selectMarker = () =>
        act(async () => {
          const click = map.on.mock.calls.findLast(
            ([event]) => event === "click",
          )![2];
          await click({ features: [{ properties: { id: ledge.id } }] });
        });
      const [first, second] = screen.getAllByRole("listitem");
      const scroll = vi.fn();
      second.scrollIntoView = scroll;
      const marker = { source: "spot-markers", id: ledge.id };
      await selectMarker();
      expect(second).toHaveAttribute("aria-current", "true");
      expect(scroll).toHaveBeenCalledOnce();
      expect(map.setFeatureState).toHaveBeenCalledWith(marker, {
        selected: true,
      });
      expect(popup.addTo).toHaveBeenCalledWith(map);
      const title = within(second).getByRole("link", { name: ledge.title });
      expect(title).toHaveAttribute("href", "/spots/ledge");
      expect(title).toHaveAttribute("target", "_blank");
      act(() => popup.once.mock.calls[0][1]());
      rerender(explorer([rail, { ...ledge }]));
      expect(second).toHaveAttribute("aria-current", "true");
      expect(popup.addTo).toHaveBeenCalledOnce();
      expect(popup.setDOMContent.mock.calls[0][0]).toBeEmptyDOMElement();

      fireEvent.mouseEnter(first);
      expect(first).toHaveAttribute("data-highlighted");
      expect(second).toHaveAttribute("aria-current", "true");
      fireEvent.mouseLeave(first);
      expect(scroll).toHaveBeenCalledOnce();
      await selectMarker();
      expect(scroll).toHaveBeenCalledTimes(2);
      expect(request).not.toHaveBeenCalled();

      if (mode === "admin") {
        const closed = popup.remove.mock.calls.length;
        fireEvent.click(
          screen.getByRole("button", { name: "Select Rail on map" }),
        );
        expect(first).toHaveAttribute("aria-current", "true");
        expect(second).not.toHaveAttribute("aria-current");
        expect(map.setFeatureState).toHaveBeenCalledWith(
          { source: "spot-markers", id: rail.id },
          { selected: true },
        );
        expect(popup.remove).toHaveBeenCalledTimes(closed + 1);
        await selectMarker();
      }
      const scrollCount = scroll.mock.calls.length;
      const closed = popup.remove.mock.calls.length;
      const opened = popup.addTo.mock.calls.length;
      const content = within(popup.setDOMContent.mock.calls.at(-1)![0]);
      rerender(
        explorer([{ ...ledge, title: "New ledge", longitude: 30.6 }, rail]),
      );
      expect(content.getByRole("heading")).toHaveTextContent("New ledge");
      expect(popup.setLngLat).toHaveBeenLastCalledWith([30.6, ledge.latitude]);
      expect(popup.remove).toHaveBeenCalledTimes(closed);
      expect(popup.addTo).toHaveBeenCalledTimes(opened);
      expect(second).toHaveAttribute("aria-current", "true");
      expect(scroll).toHaveBeenCalledTimes(scrollCount);
      rerender(explorer([rail]));
      expect(popup.remove).toHaveBeenCalledTimes(closed + 1);
      expect(content.queryByRole("heading")).toBeNull();
      expect(map.removeFeatureState).toHaveBeenCalledWith(marker, "selected");
      rerender(explorer([rail, ledge]));
      expect(popup.addTo).toHaveBeenCalledTimes(opened);
      expect(content.queryByRole("heading")).toBeNull();
      expect(screen.getAllByRole("listitem")[1]).not.toHaveAttribute(
        "aria-current",
      );
      expect(map.addLayer).toHaveBeenCalledOnce();
    },
  );

  it.each([
    ["public", undefined, false],
    ["public", undefined, true],
    ["admin", "published", false],
    ["admin", "published", true],
    ["admin", "draft", false],
    ["admin", "archived", true],
  ] as const)(
    "opens a %s marker with status %s (preview %s)",
    async (mode, status, preview) => {
      if (preview) {
        vi.stubEnv("NODE_ENV", "development");
        vi.stubEnv("NEXT_PUBLIC_MOCK_SPOTS", undefined);
      }
      const request = vi.fn();
      vi.stubGlobal("fetch", request);
      const spot = {
        id: "123",
        status,
        slug: "kyiv-rail",
        title: "Kyiv rail",
        city: "Kyiv",
        longitude: 30.52,
        latitude: 50.45,
        difficulty: mode === "admin" ? null : 3,
      } satisfies PopupSpot;
      const { rerender } = render(<SpotsMap mode={mode} spots={[spot]} />);
      await waitFor(() => expect(map.once).toHaveBeenCalledOnce());
      act(() => map.once.mock.calls[0][1]());
      const click = map.on.mock.calls.find(([event]) => event === "click");
      expect(click?.[1]).toBe("spot-markers");
      await act(async () => {
        await click?.[2]({ features: [{ properties: { id: spot.id } }] });
      });

      expect(popup.setLngLat).toHaveBeenCalledWith([30.52, 50.45]);
      expect(popup.addTo).toHaveBeenCalledWith(map);
      const content = within(popup.setDOMContent.mock.calls[0][0]);
      expect(content.getByRole("heading")).toHaveTextContent(spot.title);
      expect(content.getByText("Kyiv")).toBeTruthy();
      expect(content.getByText(/Difficulty/)).toHaveTextContent(
        mode === "admin" ? "Not rated" : "3 / 5",
      );
      const view = content.queryByRole("link", { name: "View spot" });
      if (status === "draft" || status === "archived") {
        expect(view).toBeNull();
      } else {
        expect(view).toHaveAttribute("href", "/spots/kyiv-rail");
        expect(view).toHaveAttribute("target", "_blank");
      }
      const edit = content.queryByRole("link", { name: "Edit spot" });
      if (mode === "admin" && !preview) {
        expect(edit).toHaveAttribute("href", "/admin/spots/123/edit");
      } else {
        expect(edit).toBeNull();
      }
      expect(request).not.toHaveBeenCalled();

      if (!preview) {
        rerender(<SpotsMap mode={mode} spots={[]} />);
      } else {
        fireEvent.click(content.getByRole("button", { name: "Close popup" }));
      }
      expect(popup.remove).toHaveBeenCalledOnce();
    },
  );

  it("keeps a single Kyiv map across sidebar changes and removes it on unmount", async () => {
    const { rerender, unmount } = render(
      <SpotsExplorer sidebar={<aside>All spots</aside>} />,
    );
    expect(screen.getByText("Loading map…")).toBeVisible();
    await waitFor(() => expect(Map).toHaveBeenCalledOnce());
    expect(setWorkerUrl).toHaveBeenCalledWith(
      expect.stringContaining("maplibre-gl-worker"),
    );
    expect(Map).toHaveBeenCalledWith({
      container: screen.getByRole("region", { name: "Map" }).firstElementChild,
      style: "https://tiles.openfreemap.org/styles/dark",
      center: [30.5234, 50.4501],
      zoom: 11,
      transformStyle: expect.any(Function),
    });

    const [event, onLoad] = map.once.mock.calls[0];
    expect(event).toBe("load");
    act(() => onLoad());
    expect(screen.queryByText("Loading map…")).not.toBeInTheDocument();

    rerender(<SpotsExplorer sidebar={<aside>Edit spot</aside>} />);
    expect(Map).toHaveBeenCalledOnce();
    expect(map.remove).not.toHaveBeenCalled();
    unmount();
    expect(map.remove).toHaveBeenCalledOnce();
  });

  it("does not construct a map if unmounted while MapLibre is loading", async () => {
    const { unmount } = render(<SpotsMap />);
    unmount();
    await vi.dynamicImportSettled();
    expect(Map).not.toHaveBeenCalled();
  });

  it("detaches startup listeners when the container disappears before load", async () => {
    const unsubscribe = vi.fn();
    map.on.mockReturnValueOnce({ unsubscribe });
    const { unmount } = render(<SpotsMap />);
    await waitFor(() => expect(map.once).toHaveBeenCalledOnce());
    const [, onLoad] = map.once.mock.calls[0];

    unmount();
    expect(unsubscribe).toHaveBeenCalledOnce();
    expect(map.off).toHaveBeenCalledWith("load", onLoad);
    expect(map.remove).toHaveBeenCalledOnce();
  });

  it("keeps the sidebar available when the style fails to load", async () => {
    render(<SpotsExplorer sidebar={<button>Create spot</button>} />);
    await waitFor(() => expect(map.on).toHaveBeenCalledOnce());
    const [event, onError] = map.on.mock.calls[0];
    expect(event).toBe("error");
    act(() => onError());
    expect(screen.getByText("The map could not be loaded.")).toBeVisible();
    expect(screen.getByRole("button", { name: "Create spot" })).toBeEnabled();
  });

  it("shows a fallback if WebGL initialization fails", async () => {
    vi.mocked(Map).mockImplementationOnce(function () {
      throw new Error("WebGL unavailable");
    });
    render(<SpotsMap />);
    expect(
      await screen.findByText("The map could not be loaded."),
    ).toBeVisible();
  });
});
