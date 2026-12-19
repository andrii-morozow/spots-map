"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { use, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  AdminSpotsRefreshContext,
  AdminSpotsResultsContext,
} from "@/contexts/admin-spots";
import { isSpotPreview } from "@/features/spots/spot-preview";
import type { AdminSpotSummary } from "@/features/spots/spot.types";

type Props = { kind: "create" } | { kind: "spot"; spot: AdminSpotSummary };

export function AdminSpotActions(props: Props) {
  const router = useRouter();
  const refreshSpots = use(AdminSpotsRefreshContext);
  const [archiving, setArchiving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (props.kind === "create") {
    return (
      <Button asChild size="sm">
        <Link href="/admin/spots/new">Create spot</Link>
      </Button>
    );
  }

  if (isSpotPreview()) return null;

  const results = use(AdminSpotsResultsContext);

  const archive = async () => {
    if (!window.confirm(`Archive “${props.spot.title}”?`)) return;
    setArchiving(true);
    setError(null);
    try {
      const response = await fetch(`/api/admin/spots/${props.spot.id}`, {
        method: "DELETE",
      });
      if (!response.ok) throw new Error("Spot could not be archived.");
      refreshSpots?.();
      router.refresh();
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Spot could not be archived.",
      );
    } finally {
      setArchiving(false);
    }
  };

  return (
    <div className="mt-3 flex flex-wrap items-center gap-2">
      <Button asChild size="sm" variant="outline">
        <Link href={`/admin/spots/${props.spot.id}/edit`} prefetch={false}>
          Edit
        </Link>
      </Button>
      {props.spot.status !== "archived" && (
        <Button
          size="sm"
          variant="outline"
          disabled={archiving || results?.state === "refreshing"}
          onClick={archive}
        >
          {archiving ? "Archiving…" : "Archive"}
        </Button>
      )}
      {error && (
        <p role="alert" className="basis-full text-sm text-error">
          {error}
        </p>
      )}
    </div>
  );
}
