import { AdminAccessMessage } from "@/components/admin/admin-access-message";
import { SpotForm } from "@/components/admin/spot-form/spot-form";
import { requireAdmin } from "@/server/auth/require-admin";

export const dynamic = "force-dynamic";

export default async function NewSpotPage() {
  if (!process.env.ADMIN_USER_ID)
    return <AdminAccessMessage unavailable inSidebar />;

  const access = await requireAdmin("page");
  if (!access.ok) return <AdminAccessMessage inSidebar />;

  return <SpotForm mode="create" />;
}
