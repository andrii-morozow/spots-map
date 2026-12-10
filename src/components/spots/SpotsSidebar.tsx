import type { ReactNode } from "react";

type Props = {
  eyebrow?: string;
  title: string;
  headerAction?: ReactNode;
  children: ReactNode;
  state?: "ready" | "loading" | "error" | "empty";
  emptyMessage?: string;
  errorMessage?: string;
};

export function SpotsSidebar({
  eyebrow,
  title,
  headerAction,
  children,
  state = "ready",
  emptyMessage = "No spots found.",
  errorMessage,
}: Props) {
  return (
    <aside className="flex min-h-0 flex-col border-b bg-background md:border-r md:border-b-0">
      <header className="flex items-center justify-between gap-4 border-b px-5 py-5">
        <div>
          {eyebrow && (
            <p className="text-sm font-medium text-muted-foreground">
              {eyebrow}
            </p>
          )}
          <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        </div>
        {headerAction}
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        {state === "loading" ? (
          <p role="status" className="p-6 text-sm text-muted-foreground">
            Loading spots…
          </p>
        ) : state === "error" ? (
          <p role="alert" className="p-6 text-sm text-destructive">
            {errorMessage ?? "Spots could not be loaded. Please try again."}
          </p>
        ) : state === "empty" ? (
          <p className="p-6 text-sm text-muted-foreground">{emptyMessage}</p>
        ) : (
          children
        )}
      </div>
    </aside>
  );
}
