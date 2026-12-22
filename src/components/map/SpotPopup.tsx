import { Cancel01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import Link from "next/link";
import { createPortal } from "react-dom";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { isSpotPreview } from "@/features/spots/spot-preview";
import type { PopupSpot } from "@/features/spots/spot.types";
import "./spot-popup.css";

type Props = {
  mode: "public" | "admin";
  spot: PopupSpot;
  container: HTMLElement;
  onClose: () => void;
};

export function SpotPopup({ mode, spot, container, onClose }: Props) {
  const canView = mode === "public" || spot.status === "published";
  const canEdit = mode === "admin" && !isSpotPreview();
  return createPortal(
    <Card size="sm" className="w-60 max-w-[80vw] gap-3 font-sans shadow-lg">
      <CardHeader className="gap-y-1">
        <CardTitle className="wrap-anywhere">
          <h2>{spot.title}</h2>
        </CardTitle>
        <CardDescription className="wrap-anywhere">
          {spot.city || "City not set"}
        </CardDescription>
        <CardAction>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Close popup"
            onClick={onClose}
          >
            <HugeiconsIcon icon={Cancel01Icon} aria-hidden="true" />
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent>
        <Badge variant="secondary">
          Difficulty ·{" "}
          {spot.difficulty == null ? "Not rated" : `${spot.difficulty} / 5`}
        </Badge>
      </CardContent>
      {(canView || canEdit) && (
        <CardFooter className="flex-wrap gap-2">
          {canView && (
            <Button asChild size="sm" className="flex-1">
              <a href={`/spots/${spot.slug}`} target="_blank" rel="noopener">
                View spot
              </a>
            </Button>
          )}
          {canEdit && (
            <Button asChild size="sm" variant="outline" className="flex-1">
              <Link href={`/admin/spots/${spot.id}/edit`} prefetch={false}>
                Edit spot
              </Link>
            </Button>
          )}
        </CardFooter>
      )}
    </Card>,
    container,
  );
}
