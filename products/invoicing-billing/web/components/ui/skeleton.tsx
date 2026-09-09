import { cn } from "@/lib/cn";

export function Skeleton({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "bg-surface-raised block animate-pulse rounded-lg",
        className,
      )}
    />
  );
}
