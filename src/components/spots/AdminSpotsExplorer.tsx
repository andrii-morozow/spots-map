"use client";

import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import {
  AdminSpotsRefreshContext,
  AdminSpotsResultsContext,
} from "@/contexts/admin-spots";
import {
  SetSpotLocationPickerContext,
  type SpotLocationPicker,
} from "@/features/explorer/spot-location-picker";
import { useViewportSpots } from "@/features/explorer/use-viewport-spots";
import { AdminSpotsSidebar } from "./AdminSpotsSidebar";
import { SpotsExplorer } from "./SpotsExplorer";

export function AdminSpotsExplorer({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { results, onViewportChange, refresh } = useViewportSpots("admin");
  const [locationPicker, setLocationPicker] =
    useState<SpotLocationPicker | null>(null);
  return (
    <SpotsExplorer
      mode="admin"
      formPath={pathname.startsWith("/admin/spots/") ? pathname : undefined}
      sidebar={
        <AdminSpotsSidebar>
          <AdminSpotsRefreshContext value={refresh}>
            <AdminSpotsResultsContext value={results}>
              <SetSpotLocationPickerContext value={setLocationPicker}>
                {children}
              </SetSpotLocationPickerContext>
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
