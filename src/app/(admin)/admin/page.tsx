import { AdminAccessMessage } from "@/components/admin/admin-access-message";
import { SpotsSidebarContent } from "@/components/spots/SpotsSidebar";
import { SpotsList } from "@/components/spots/spots-list/SpotsList";
import { requireAdmin } from "@/server/auth/require-admin";
import { listAdminSpots } from "@/features/spots/server/spot.service";

export default async function AdminPage() {
  if (!process.env.ADMIN_USER_ID) {
    return <AdminAccessMessage unavailable inSidebar />;
  }

  const access = await requireAdmin("page");
  if (!access.ok) {
    return <AdminAccessMessage inSidebar />;
  }

  let spots: Awaited<ReturnType<typeof listAdminSpots>> = [];
  let loadError = false;
  try {
    spots = await listAdminSpots();
  } catch {
    loadError = true;
  }

  return (
    <SpotsSidebarContent
      state={loadError ? "error" : spots.length ? "ready" : "empty"}
      emptyMessage="No spots yet. Create a spot to get started."
      errorMessage="Spots could not be loaded. Check the database setup and try again."
    >
      <SpotsList mode="admin" spots={spots} />
    </SpotsSidebarContent>
  );
}
