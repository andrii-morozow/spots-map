"use client";

import { createContext } from "react";

export type SpotSelection = {
  id: string;
  source: "marker" | "card";
};

export const SpotSelectionContext = createContext<{
  selection: SpotSelection | null;
  selectSpot: (selection: SpotSelection) => void;
} | null>(null);
