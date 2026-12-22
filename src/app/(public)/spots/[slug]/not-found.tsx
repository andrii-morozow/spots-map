import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function SpotNotFound() {
  return (
    <main className="mx-auto max-w-md space-y-5 px-5 py-20 text-center">
      <h1 className="text-2xl font-semibold">Spot not found</h1>
      <p className="text-muted-foreground">
        Check the link or explore other spots on the map.
      </p>
      <Button asChild>
        <Link href="/">Back to map</Link>
      </Button>
    </main>
  );
}
