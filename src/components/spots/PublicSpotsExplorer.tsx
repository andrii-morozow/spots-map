"use client";

import { SignInButton, useUser } from "@clerk/nextjs";
import Link from "next/link";
import {
  AccountButton,
  AccountButtonSkeleton,
} from "@/components/auth/account-button";
import { Button } from "@/components/ui/button";
import type { SpotLocationPicker } from "@/features/explorer/spot-location-picker";
import { useViewportSpots } from "@/features/explorer/use-viewport-spots";
import { PublicSpotsSidebar } from "./PublicSpotsSidebar";
import { SpotsExplorer } from "./SpotsExplorer";

function AccountActions() {
  const { isLoaded, isSignedIn } = useUser();
  if (!isLoaded) return <AccountButtonSkeleton />;

  if (!isSignedIn) {
    return (
      <SignInButton mode="modal">
        <Button size="sm">Sign in</Button>
      </SignInButton>
    );
  }

  return (
    <div className="flex items-center gap-3">
      <Button asChild size="sm" variant="outline">
        <Link href="/admin">Admin</Link>
      </Button>
      <AccountButton />
    </div>
  );
}

export function PublicSpotsExplorer({
  locationPicker,
}: {
  locationPicker?: SpotLocationPicker | null;
}) {
  const { results, onViewportChange } = useViewportSpots("public");
  return (
    <SpotsExplorer
      mode="public"
      locationPicker={locationPicker}
      sidebar={
        <PublicSpotsSidebar {...results} headerAction={<AccountActions />} />
      }
      spots={results.spots}
      onViewportChange={onViewportChange}
    />
  );
}
