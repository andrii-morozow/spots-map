"use client";

import { createContext } from "react";
import type { SpotCoordinates } from "@/features/spots/spot.types";

export type AdminLocationPickerProps = {
  value: { latitude: number | null; longitude: number | null };
  onChange: (next: SpotCoordinates) => void;
};

export const SetAdminLocationPickerContext = createContext<
  ((picker: AdminLocationPickerProps | null) => void) | null
>(null);
