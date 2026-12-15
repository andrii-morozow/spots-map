import { AdminAccessMessage } from "@/components/admin/admin-access-message";
import { AdminViewportList } from "@/components/spots/AdminSpotsExplorer";
import { requireAdmin } from "@/server/auth/require-admin";

export default async function AdminPage() {
  if (!process.env.ADMIN_USER_ID) {
    return <AdminAccessMessage unavailable inSidebar />;
  }

  const access = await requireAdmin("page");
  if (!access.ok) {
    return <AdminAccessMessage inSidebar />;
  }

  return <AdminViewportList />;
}
