import type { ReactNode } from "react";
import { AccountButton } from "@/components/auth/account-button";
import { AdminSpotActions } from "./AdminSpotActions";
import { SpotsSidebar } from "./SpotsSidebar";

export function AdminSpotsSidebar({ children }: { children: ReactNode }) {
  return (
    <SpotsSidebar
      eyebrow="Spots management"
      title="All spots"
      headerAction={
        <div className="flex items-center gap-3">
          <AdminSpotActions kind="create" />
          <AccountButton />
        </div>
      }
    >
      {children}
    </SpotsSidebar>
  );
}
