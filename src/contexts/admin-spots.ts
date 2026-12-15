"use client";

import { createContext } from "react";
import type { Results } from "@/components/spots/use-viewport-spots";

export const AdminSpotsResultsContext = createContext<Results<"admin"> | null>(
  null,
);
export const AdminSpotsRefreshContext = createContext<(() => void) | null>(
  null,
);
