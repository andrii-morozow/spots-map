import type { Metadata } from "next";
import { AccountButton } from "@/components/auth/account-button";
import { AdminAccessMessage } from "@/components/admin/admin-access-message";
import { AdminSpotsSidebar } from "@/components/spots/AdminSpotsSidebar";
import { SpotsExplorer } from "@/components/spots/SpotsExplorer";
import { requireAdmin } from "@/server/auth/require-admin";
import { listAdminSpots } from "@/features/spots/server/spot.service";

export const metadata: Metadata = {
  title: "Spots Admin",
  description: "Manage spots on the map",
};

export default async function AdminPage() {
  if (!process.env.ADMIN_USER_ID) {
    return <AdminAccessMessage unavailable />;
  }

  const access = await requireAdmin();
  if (!access.ok) {
    return <AdminAccessMessage />;
  }

  let spots: Awaited<ReturnType<typeof listAdminSpots>> = [];
  let loadError = false;
  try {
    spots = await listAdminSpots();
  } catch {
    spots = [];
    loadError = true;
  }

  return (
    <div className="relative">
      <SpotsExplorer
        sidebar={
          <AdminSpotsSidebar
            state={loadError ? "error" : undefined}
            errorMessage="Spots could not be loaded. Please try again."
            spots={spots.map(
              ({
                id,
                title,
                slug,
                city,
                difficulty,
                sportTypes,
                spotTypes,
                status,
              }) => ({
                id,
                title,
                slug,
                city,
                difficulty,
                sportTypes,
                spotTypes,
                status,
              }),
            )}
          />
        }
      />
      <div className="absolute right-4 bottom-4 z-50 md:top-4 md:right-auto md:bottom-auto md:left-[calc(36%+1rem)]">
        <AccountButton />
      </div>
    </div>
  );
}
