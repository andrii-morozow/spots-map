import type { ReactNode } from "react";

export function SpotsList({ children }: { children: ReactNode }) {
  return <ul className="divide-y">{children}</ul>;
}
