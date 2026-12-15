"use client";

import { createContext, use, type ReactNode } from "react";
import { AdminSpotsSidebar } from "./AdminSpotsSidebar";
import { RefreshAdminSpots } from "./refresh-admin-spots";
import { SpotsExplorer } from "./SpotsExplorer";
import { SpotsSidebarContent } from "./SpotsSidebar";
import { SpotsList } from "./spots-list/SpotsList";
import { useViewportSpots, type Results } from "./use-viewport-spots";

const AdminResults = createContext<Results<"admin"> | null>(null);

export function AdminSpotsExplorer({ children }: { children: ReactNode }) {
  const { results, onViewportChange, refresh } = useViewportSpots("admin");
  return (
    <SpotsExplorer
      sidebar={
        <AdminSpotsSidebar>
          <RefreshAdminSpots value={refresh}>
            <AdminResults value={results}>{children}</AdminResults>
          </RefreshAdminSpots>
        </AdminSpotsSidebar>
      }
      onViewportChange={onViewportChange}
    />
  );
}

export function AdminViewportList() {
  const results = use(AdminResults);
  if (!results)
    throw new Error("AdminViewportList requires AdminSpotsExplorer");
  return (
    <SpotsSidebarContent
      state={results.state}
      emptyMessage={results.emptyMessage ?? "No spots in this area."}
      errorMessage={results.errorMessage}
    >
      <SpotsList mode="admin" spots={results.spots} />
    </SpotsSidebarContent>
  );
}
