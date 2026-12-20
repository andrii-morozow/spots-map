"use client";

import { createContext, useMemo, useState, type ReactNode } from "react";
import type { PopupSpot } from "@/features/spots/spot.types";

type SpotSelection = {
  id: string;
  source: "marker" | "card";
};

export type SpotInteractions = {
  highlightedId: string | null;
  onHover: (id: string | null) => void;
  onFocus: (id: string | null) => void;
  selection: SpotSelection | null;
  selectedSpot: PopupSpot | undefined;
  selectSpot: (selection: SpotSelection) => void;
};

export const SpotInteractionsContext = createContext<SpotInteractions | null>(
  null,
);

export function SpotInteractionsProvider({
  spots,
  children,
}: {
  spots?: readonly PopupSpot[];
  children: ReactNode;
}) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const [selection, setSelection] = useState<SpotSelection | null>(null);
  const spotsById = useMemo(
    () => new Map(spots?.map((spot) => [spot.id, spot])),
    [spots],
  );
  const selectedSpot = selection ? spotsById.get(selection.id) : undefined;

  // Forget missing IDs so returning to the same bounds cannot reactivate them.
  if (hoveredId !== null && !spotsById.has(hoveredId)) setHoveredId(null);
  if (focusedId !== null && !spotsById.has(focusedId)) setFocusedId(null);
  if (selection && !selectedSpot) setSelection(null);

  const highlightedId = hoveredId ?? focusedId;
  const value = useMemo(
    () => ({
      highlightedId,
      onHover: setHoveredId,
      onFocus: setFocusedId,
      selection,
      selectedSpot,
      selectSpot: setSelection,
    }),
    [highlightedId, selection, selectedSpot],
  );

  return (
    <SpotInteractionsContext value={value}>{children}</SpotInteractionsContext>
  );
}
