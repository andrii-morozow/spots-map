"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <section className="flex justify-center p-6 text-center">
      <div className="max-w-md space-y-4">
        <h2 className="text-xl font-semibold text-error">
          We couldn’t open the admin page
        </h2>
        <p className="text-muted-foreground">
          Something went wrong. Try again, or return to the map.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <Button onClick={reset}>Try again</Button>
          <Button asChild variant="outline">
            <Link href="/map">Back to map</Link>
          </Button>
        </div>
        {error.digest && (
          <p className="text-xs text-muted-foreground">
            Error reference: {error.digest}
          </p>
        )}
      </div>
    </section>
  );
}
