"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import {
  AdminSpotsRefreshContext,
  AdminSpotsResultsContext,
} from "@/contexts/admin-spots";
import { AdminSpotsSidebar } from "./AdminSpotsSidebar";
import { SpotsExplorer } from "./SpotsExplorer";
import { useViewportSpots } from "./use-viewport-spots";

export function AdminSpotsExplorer({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { results, onViewportChange, refresh } = useViewportSpots("admin");
  return (
    <SpotsExplorer
      mode="admin"
      formPath={pathname.startsWith("/admin/spots/") ? pathname : undefined}
      sidebar={
        <AdminSpotsSidebar>
          <AdminSpotsRefreshContext value={refresh}>
            <AdminSpotsResultsContext value={results}>
              {children}
            </AdminSpotsResultsContext>
          </AdminSpotsRefreshContext>
        </AdminSpotsSidebar>
      }
      spots={results.spots}
      onViewportChange={onViewportChange}
    />
  );
}
