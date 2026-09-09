import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";

export function EmptyState({
  filtered = false,
  noun = "notes",
  href,
  action,
}: {
  filtered?: boolean;
  noun?: string;
  href?: string;
  action?: string;
}) {
  const destination =
    href ?? (filtered ? "/examples/notes" : "/examples/notes/new");
  const label = action ?? (filtered ? "Clear filters" : "Create note");
  return (
    <section className="border-border bg-surface grid min-h-72 place-items-center rounded-xl border border-dashed p-8 text-center">
      <div className="max-w-sm">
        <Icon
          name={noun === "API keys" ? "key" : "file"}
          className="text-muted-foreground mx-auto size-7"
        />
        <h2 className="mt-4 text-lg font-semibold">
          {filtered ? `No matching ${noun}` : `No ${noun} yet`}
        </h2>
        <p className="text-muted-foreground mt-2 text-sm leading-6">
          {filtered
            ? "Try another selection or clear the current filters."
            : `Create the first ${noun === "API keys" ? "credential" : "note"} to begin.`}
        </p>
        <Button asChild className="mt-5">
          <Link href={destination}>{label}</Link>
        </Button>
      </div>
    </section>
  );
}
