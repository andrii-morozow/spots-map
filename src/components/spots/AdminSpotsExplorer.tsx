"use client";

import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import {
  AdminSpotsRefreshContext,
  AdminSpotsResultsContext,
} from "@/contexts/admin-spots";
import {
  SetAdminLocationPickerContext,
  type AdminLocationPickerProps,
} from "@/features/explorer/admin-location";
import { useViewportSpots } from "@/features/explorer/use-viewport-spots";
import { AdminSpotsSidebar } from "./AdminSpotsSidebar";
import { SpotsExplorer } from "./SpotsExplorer";

export function AdminSpotsExplorer({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { results, onViewportChange, refresh } = useViewportSpots("admin");
  const [locationPicker, setLocationPicker] =
    useState<AdminLocationPickerProps | null>(null);
  return (
    <SpotsExplorer
      mode="admin"
      formPath={pathname.startsWith("/admin/spots/") ? pathname : undefined}
      sidebar={
        <AdminSpotsSidebar>
          <AdminSpotsRefreshContext value={refresh}>
            <AdminSpotsResultsContext value={results}>
              <SetAdminLocationPickerContext value={setLocationPicker}>
                {children}
              </SetAdminLocationPickerContext>
            </AdminSpotsResultsContext>
          </AdminSpotsRefreshContext>
        </AdminSpotsSidebar>
      }
      spots={results.spots}
      locationPicker={locationPicker}
      onViewportChange={onViewportChange}
    />
  );
}
