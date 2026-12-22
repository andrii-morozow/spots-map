"use client";

import { createContext } from "react";
import type { SpotCoordinates } from "@/features/spots/spot.types";

export type SpotLocationPicker = {
  value: { latitude: number | null; longitude: number | null };
  onChange: (next: SpotCoordinates) => void;
};

export const SetSpotLocationPickerContext = createContext<
  ((picker: SpotLocationPicker | null) => void) | null
>(null);
