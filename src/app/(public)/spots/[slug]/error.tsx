"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function SpotError({ retry }: { retry: () => void }) {
  return (
    <main className="mx-auto max-w-md space-y-5 px-5 py-20 text-center">
      <h1 className="text-2xl font-semibold">We couldn’t load this spot</h1>
      <div className="flex flex-wrap justify-center gap-3">
        <Button onClick={retry}>Try again</Button>
        <Button asChild variant="outline">
          <Link href="/">Back to map</Link>
        </Button>
      </div>
    </main>
  );
}
