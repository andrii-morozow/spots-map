import type { ComponentProps, ReactNode } from "react";
import { isSpotPreview } from "@/features/spots/spot-preview";
import { SpotsSidebarContent } from "./SpotsSidebarContent";

type Props = ComponentProps<typeof SpotsSidebarContent> & {
  eyebrow?: string;
  title: string;
  headerAction?: ReactNode;
};

export function SpotsSidebar({
  eyebrow,
  title,
  headerAction,
  ...content
}: Props) {
  return (
    <aside className="flex min-h-0 flex-col border-b bg-background md:border-r md:border-b-0">
      <header className="flex items-center justify-between gap-4 border-b px-5 py-5">
        <div>
          {eyebrow && (
            <p className="text-sm font-medium text-muted-foreground">
              {isSpotPreview() ? "Sample spots · Read only" : eyebrow}
            </p>
          )}
          <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        </div>
        {headerAction}
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <SpotsSidebarContent {...content} />
      </div>
    </aside>
  );
}
