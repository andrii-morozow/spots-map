import { Edit02Icon, ListViewIcon, MapsIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Props = {
  sidebar: ReactNode;
  map: ReactNode;
  formPath?: string;
};

// Keep both panels sized so MapLibre and selected-row scrolling work offscreen.
const panel =
  "col-start-1 row-start-1 grid min-h-0 min-w-0 grid-cols-1 grid-rows-1 md:contents";
// MapLibre controls override inherited visibility and popup badges transition it.
const hiddenPanel =
  "max-md:invisible max-md:**:invisible! max-md:**:transition-none";

export function ExplorerLayout({ sidebar, map, formPath }: Props) {
  const [mobile, setMobile] = useState({ formPath, showMap: !formPath });

  // Follow admin navigation, including edits opened from a map popup.
  if (mobile.formPath !== formPath) {
    setMobile({ formPath, showMap: false });
  }

  return (
    <main className="grid h-dvh min-h-0 grid-cols-1 grid-rows-[minmax(0,1fr)_auto] overflow-hidden bg-background text-foreground md:grid-cols-[minmax(20rem,36%)_1fr] md:grid-rows-1">
      <div className={cn(panel, mobile.showMap && hiddenPanel)}>{sidebar}</div>
      <div className={cn(panel, !mobile.showMap && hiddenPanel)}>{map}</div>
      <div
        role="group"
        aria-label="Spots view"
        className="row-start-2 grid grid-cols-2 gap-2 border-t px-4 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] md:hidden"
      >
        <Button
          type="button"
          variant={mobile.showMap ? "default" : "ghost"}
          className="h-11"
          aria-pressed={mobile.showMap}
          onClick={() => setMobile({ formPath, showMap: true })}
        >
          <HugeiconsIcon icon={MapsIcon} aria-hidden="true" />
          Map
        </Button>
        <Button
          type="button"
          variant={mobile.showMap ? "ghost" : "default"}
          className="h-11"
          aria-pressed={!mobile.showMap}
          onClick={() => setMobile({ formPath, showMap: false })}
        >
          <HugeiconsIcon
            icon={formPath ? Edit02Icon : ListViewIcon}
            aria-hidden="true"
          />
          {formPath ? "Form" : "List"}
        </Button>
      </div>
    </main>
  );
}
