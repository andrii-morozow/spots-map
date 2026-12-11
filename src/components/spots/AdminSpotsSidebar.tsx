import type { ReactNode } from "react";
import { AdminSpotActions } from "./AdminSpotActions";
import { SpotsSidebar } from "./SpotsSidebar";

export function AdminSpotsSidebar({ children }: { children: ReactNode }) {
  return (
    <SpotsSidebar
      eyebrow="Spots management"
      title="All spots"
      headerAction={<AdminSpotActions kind="create" />}
    >
      {children}
    </SpotsSidebar>
  );
}
