import type { ReactNode } from "react";

type Props = {
  children: ReactNode;
  state?: "ready" | "loading" | "error" | "empty";
  emptyMessage?: string;
  errorMessage?: string;
};

export function SpotsSidebarContent({
  children,
  state = "ready",
  emptyMessage = "No spots found.",
  errorMessage,
}: Props) {
  if (state === "loading") {
    return (
      <p role="status" className="p-6 text-sm text-muted-foreground">
        Loading spots…
      </p>
    );
  }
  if (state === "error") {
    return (
      <p role="alert" className="p-6 text-sm text-error">
        {errorMessage ?? "Spots could not be loaded. Please try again."}
      </p>
    );
  }
  if (state === "empty") {
    return <p className="p-6 text-sm text-muted-foreground">{emptyMessage}</p>;
  }
  return children;
}
