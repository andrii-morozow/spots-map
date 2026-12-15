import { act, render, screen, waitFor } from "@testing-library/react";
import { Map, setWorkerUrl } from "maplibre-gl";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SpotsExplorer } from "@/components/spots/SpotsExplorer";
import { SpotsMap } from "./SpotsMap";

const map = vi.hoisted(() => ({
  addControl: vi.fn(),
  getSource: vi.fn(),
  on: vi.fn().mockReturnValue({ unsubscribe: vi.fn() }),
  once: vi.fn(),
  off: vi.fn(),
  remove: vi.fn(),
}));

vi.mock("maplibre-gl", () => ({
  Map: vi.fn(function () {
    return map;
  }),
  NavigationControl: class {},
  setWorkerUrl: vi.fn(),
}));

describe("SpotsMap", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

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
