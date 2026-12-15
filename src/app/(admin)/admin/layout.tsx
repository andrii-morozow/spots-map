import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AdminAccessMessage } from "@/components/admin/admin-access-message";
import { AdminSpotsSidebar } from "@/components/spots/AdminSpotsSidebar";
import { SpotsExplorer } from "@/components/spots/SpotsExplorer";
import { requireAdmin } from "@/server/auth/require-admin";

export const metadata: Metadata = {
  title: "Spots Admin",
  description: "Manage spots on the map",
};

export const dynamic = "force-dynamic";

export default async function AdminExplorerLayout({
  children,
}: {
  children: ReactNode;
}) {
  if (!process.env.ADMIN_USER_ID) return <AdminAccessMessage unavailable />;

  const access = await requireAdmin("page");
  if (!access.ok) return <AdminAccessMessage />;

  return (
    <SpotsExplorer
      sidebar={<AdminSpotsSidebar>{children}</AdminSpotsSidebar>}
    />
  );
}
