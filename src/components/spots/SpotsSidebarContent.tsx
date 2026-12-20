import type { ReactNode } from "react";
import type { ViewportState } from "@/features/explorer/use-viewport-spots";
import { Loader } from "./spots-list/Loader";

type Props = {
  children: ReactNode;
  count: number;
  state?: ViewportState;
  emptyMessage?: string;
  errorMessage?: string;
  truncated?: boolean;
};

export function SpotsSidebarContent({
  children,
  count,
  state = count ? "ready" : "empty",
  emptyMessage = "No spots found.",
  errorMessage,
  truncated,
}: Props) {
  if (state === "loading") return <Loader />;
  if (state === "error") {
    return (
      <p role="alert" className="p-6 text-sm text-error">
        {errorMessage ?? "Spots could not be loaded. Please try again."}
      </p>
    );
  }
  return (
    <>
      <div
        role="status"
        className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b bg-card px-4 py-2 text-sm text-muted-foreground"
      >
        <span>
          {truncated
            ? `Showing the first ${count} spots. Zoom in to see more.`
            : `${count} ${count === 1 ? "spot" : "spots"} loaded`}
        </span>
        {state === "refreshing" && (
          <span className="motion-safe:animate-pulse">Refreshing…</span>
        )}
      </div>
      {state === "empty" ? (
        <p className="p-6 text-sm text-muted-foreground">{emptyMessage}</p>
      ) : (
        children
      )}
    </>
  );
}
