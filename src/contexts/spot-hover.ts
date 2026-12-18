"use client";

import { createContext } from "react";

export type SpotHover = {
  highlightedId: string | null;
  onHover: (id: string | null) => void;
  onFocus: (id: string | null) => void;
};

export const SpotHoverContext = createContext<SpotHover | null>(null);
