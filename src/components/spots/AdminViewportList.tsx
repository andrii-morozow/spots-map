"use client";

import { use } from "react";
import { AdminSpotsResultsContext } from "@/contexts/admin-spots";
import { SpotsSidebarContent } from "./SpotsSidebarContent";
import { SpotsList } from "./spots-list/SpotsList";

export function AdminViewportList() {
  const results = use(AdminSpotsResultsContext);
  if (!results) {
    throw new Error("AdminViewportList requires AdminSpotsExplorer");
  }

  return (
    <SpotsSidebarContent
      count={results.spots.length}
      state={results.state}
      truncated={results.truncated}
      emptyMessage={results.emptyMessage ?? "No spots in this area."}
      errorMessage={results.errorMessage}
    >
      <SpotsList mode="admin" spots={results.spots} />
    </SpotsSidebarContent>
  );
}
