import { createContext } from "react";

export const RefreshAdminSpots = createContext<(() => void) | null>(null);
