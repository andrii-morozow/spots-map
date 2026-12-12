import { notFound } from "next/navigation";
import { AdminAccessMessage } from "@/components/admin/admin-access-message";
import { SpotForm } from "@/components/admin/spot-form/spot-form";
import { toSpotFormValues } from "@/components/admin/spot-form/spot-form.utils";
import { getAdminSpotById } from "@/features/spots/server/spot.service";
import { spotIdSchema } from "@/features/spots/spot.schemas";
import { requireAdmin } from "@/server/auth/require-admin";

export const dynamic = "force-dynamic";

export default async function EditSpotPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  if (!process.env.ADMIN_USER_ID)
    return <AdminAccessMessage unavailable inSidebar />;

  const access = await requireAdmin("page");
  if (!access.ok) return <AdminAccessMessage inSidebar />;

  const id = spotIdSchema.safeParse((await params).id);
  if (!id.success) notFound();

  const spot = await getAdminSpotById(id.data);
  if (!spot) notFound();

  return (
    <SpotForm
      key={spot.id}
      mode="edit"
      spotId={spot.id}
      initialValues={toSpotFormValues(spot)}
    />
  );
}
