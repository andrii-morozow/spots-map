"use client";

import { UserButton } from "@clerk/nextjs";
import { Skeleton } from "@/components/ui/skeleton";

export function AccountButtonSkeleton() {
  return (
    <Skeleton aria-hidden="true" className="size-7 shrink-0 rounded-full" />
  );
}

export function AccountButton() {
  return <UserButton fallback={<AccountButtonSkeleton />} />;
}
