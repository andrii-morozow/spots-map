import { renderHook, waitFor } from "@testing-library/react";
import { Marker, type Map as MapLibreMap } from "maplibre-gl";
import { beforeEach, expect, it, vi } from "vitest";
import { useSpotLocationPicker } from "./use-spot-location-picker";

const pin = vi.hoisted(() => ({
  on: vi.fn().mockReturnValue({ unsubscribe: vi.fn() }),
  setLngLat: vi.fn(),
  getLngLat: vi.fn(),
  addTo: vi.fn(),
  remove: vi.fn(),
}));

vi.mock("maplibre-gl", () => ({
  Marker: vi.fn(function () {
    return pin;
  }),
}));

beforeEach(() => {
  vi.clearAllMocks();
});

it("picks on click and dragend and follows manual edits without resetting the camera on clear", async () => {
  const unsubscribe = vi.fn();
  const map = {
    jumpTo: vi.fn(),
    setCenter: vi.fn(),
    on: vi.fn().mockReturnValue({ unsubscribe }),
  };
  const onChange = vi.fn();
  const picker = (latitude: number | null, longitude: number | null) => ({
    value: { latitude, longitude },
    onChange,
  });
  const { rerender, unmount } = renderHook(
    (props) => useSpotLocationPicker(map as unknown as MapLibreMap, props),
    { initialProps: picker(null, null) },
  );
  expect(map.jumpTo).toHaveBeenCalledWith({
    center: [30.5234, 50.4501],
    zoom: 11,
  });
  expect(Marker).not.toHaveBeenCalled();
  const [event, click] = map.on.mock.calls[0];
  expect(event).toBe("click");
  click({ lngLat: { wrap: () => ({ lat: 50.4501234, lng: -30.5234568 }) } });
  expect(onChange).toHaveBeenCalledWith({
    latitude: 50.450123,
    longitude: -30.523457,
  });
  rerender(picker(50.450123, -30.523457));
  await waitFor(() => expect(pin.addTo).toHaveBeenCalledWith(map));
  expect(Marker).toHaveBeenCalledWith(
    expect.objectContaining({ draggable: true }),
  );
  expect(pin.setLngLat).toHaveBeenCalledWith([-30.523457, 50.450123]);
  expect(map.setCenter).not.toHaveBeenCalled();
  expect(pin.on).toHaveBeenCalledOnce();
  const [dragEvent, endDrag] = pin.on.mock.calls[0];
  expect(dragEvent).toBe("dragend");
  pin.getLngLat.mockReturnValue({ wrap: () => ({ lat: -12.3456789, lng: 0 }) });
  const updated = vi.fn();
  rerender({ ...picker(50.450123, -30.523457), onChange: updated });
  endDrag();
  expect(map.on).toHaveBeenCalledOnce();
  expect(onChange).toHaveBeenCalledOnce();
  expect(updated).toHaveBeenCalledWith({
    latitude: -12.345679,
    longitude: 0,
  });
  rerender(picker(-12.345679, 0));
  rerender(picker(0, 15));
  expect(pin.setLngLat).toHaveBeenLastCalledWith([15, 0]);
  expect(map.setCenter).toHaveBeenCalledWith([15, 0]);
  expect(Marker).toHaveBeenCalledOnce();
  rerender(picker(null, 15));
  expect(pin.remove).toHaveBeenCalledOnce();
  expect(map.jumpTo).toHaveBeenCalledOnce();
  unmount();
  expect(unsubscribe).toHaveBeenCalledOnce();
});

it("cancels a pending pin when picking ends and starts a fresh session on reentry", async () => {
  const unsubscribe = vi.fn();
  const map = {
    jumpTo: vi.fn(),
    setCenter: vi.fn(),
    on: vi.fn().mockReturnValue({ unsubscribe }),
  };
  const picker = { value: { latitude: 1, longitude: 2 }, onChange: vi.fn() };
  const { rerender } = renderHook(
    (props: typeof picker | null) =>
      useSpotLocationPicker(map as unknown as MapLibreMap, props),
    { initialProps: picker as typeof picker | null },
  );
  rerender(null);
  await vi.dynamicImportSettled();
  expect(Marker).not.toHaveBeenCalled();
  expect(unsubscribe).toHaveBeenCalledOnce();
  rerender(picker);
  await waitFor(() => expect(pin.addTo).toHaveBeenCalledOnce());
  expect(map.on).toHaveBeenCalledTimes(2);
  expect(map.jumpTo).not.toHaveBeenCalled();
});
