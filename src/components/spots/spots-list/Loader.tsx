import { Skeleton } from "@/components/ui/skeleton";

export function Loader() {
  return (
    <div role="status">
      <span className="sr-only">Loading spots…</span>
      <div aria-hidden="true" className="divide-y">
        <div className="px-4 py-3">
          <Skeleton className="h-3 w-24" />
        </div>
        {[1, 2, 3].map((id) => (
          <div key={id} className="space-y-3 p-4">
            <div className="flex items-center gap-3">
              <Skeleton className="h-16 w-20 shrink-0 rounded-lg" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-4 w-1/3" />
              </div>
            </div>
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-4 w-3/4" />
          </div>
        ))}
      </div>
    </div>
  );
}
