import type { ReactNode } from "react";
import type { SpotStatus, SportType, SpotType } from "@/constants/spot";

export type ExplorerSpot = {
  id: string;
  title: string;
  slug: string;
  city: string | null;
  difficulty: number | null;
  sportTypes: SportType[];
  spotTypes: SpotType[];
};

export type AdminExplorerSpot = ExplorerSpot & { status: SpotStatus };

type SpotsExplorerProps = { sidebar: ReactNode };

export function SpotsExplorer({ sidebar }: SpotsExplorerProps) {
  return (
    <main className="grid h-dvh min-h-0 grid-cols-1 grid-rows-[minmax(0,60fr)_minmax(10rem,40fr)] overflow-hidden bg-background text-foreground md:grid-cols-[minmax(20rem,36%)_1fr] md:grid-rows-1">
      {sidebar}
      <section aria-label="Map" className="relative min-h-0 bg-muted">
        <div className="absolute inset-0 grid place-items-center bg-[radial-gradient(ellipse_at_center,var(--color-background),var(--color-muted))]">
          <div className="rounded-xl border bg-background/90 px-5 py-4 text-center shadow-sm">
            <p className="font-medium">Map preview</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Interactive map coming soon
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
