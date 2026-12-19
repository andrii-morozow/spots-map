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
  const admin = mode === "admin";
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
      {!isSpotPreview() && (
        <CardFooter>
          <Button asChild size="sm" className="w-full">
            <Link
              href={
                admin ? `/admin/spots/${spot.id}/edit` : `/spots/${spot.slug}`
              }
              prefetch={false}
            >
              {admin ? "Edit spot" : "View spot"}
            </Link>
          </Button>
        </CardFooter>
      )}
    </Card>,
    container,
  );
}
