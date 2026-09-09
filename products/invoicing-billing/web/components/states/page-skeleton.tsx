import { Skeleton } from "@/components/ui/skeleton";

export function PageSkeleton() {
  return (
    <div aria-label="Loading page" aria-busy="true" className="space-y-6">
      <div className="space-y-3">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-9 w-64" />
      </div>
      <div className="border-border bg-surface space-y-3 rounded-xl border p-5">
        {Array.from({ length: 6 }, (_, index) => (
          <Skeleton className="h-14 w-full" key={index} />
        ))}
      </div>
    </div>
  );
}
