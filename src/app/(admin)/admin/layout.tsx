import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AccountButton } from "@/components/auth/account-button";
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
    <div className="relative">
      <SpotsExplorer
        sidebar={<AdminSpotsSidebar>{children}</AdminSpotsSidebar>}
      />
      <div className="absolute right-4 bottom-4 z-50 md:top-4 md:right-auto md:bottom-auto md:left-[calc(max(20rem,36%)+1rem)]">
        <AccountButton />
      </div>
    </div>
  );
}
