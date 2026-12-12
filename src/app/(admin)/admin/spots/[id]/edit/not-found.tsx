import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function SpotNotFound() {
  return (
    <section className="space-y-4 p-5">
      <h2 className="text-xl font-semibold text-error">Spot not found</h2>
      <Button asChild size="sm" variant="outline">
        <Link href="/admin">Back to spots</Link>
      </Button>
    </section>
  );
}
