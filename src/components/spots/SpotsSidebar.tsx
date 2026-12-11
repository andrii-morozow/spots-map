import type { ReactNode } from "react";

type ContentProps = {
  children: ReactNode;
  state?: "ready" | "loading" | "error" | "empty";
  emptyMessage?: string;
  errorMessage?: string;
};

type Props = ContentProps & {
  eyebrow?: string;
  title: string;
  headerAction?: ReactNode;
};

export function SpotsSidebarContent({
  children,
  state = "ready",
  emptyMessage = "No spots found.",
  errorMessage,
}: ContentProps) {
  if (state === "loading") {
    return (
      <p role="status" className="p-6 text-sm text-muted-foreground">
        Loading spots…
      </p>
    );
  }
  if (state === "error") {
    return (
      <p role="alert" className="p-6 text-sm text-destructive">
        {errorMessage ?? "Spots could not be loaded. Please try again."}
      </p>
    );
  }
  if (state === "empty") {
    return <p className="p-6 text-sm text-muted-foreground">{emptyMessage}</p>;
  }
  return children;
}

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
              {eyebrow}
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
