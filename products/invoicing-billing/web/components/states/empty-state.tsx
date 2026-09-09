import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";

export function EmptyState({
  filtered = false,
  noun = "notes",
  collectionHref = "/examples/notes",
  createHref = "/examples/notes/new",
}: {
  filtered?: boolean;
  noun?: string;
  collectionHref?: string;
  createHref?: string;
}) {
  return (
    <section className="border-border bg-surface grid min-h-72 place-items-center rounded-xl border border-dashed p-8 text-center">
      <div className="max-w-sm">
        <Icon name="file" className="text-muted-foreground mx-auto size-7" />
        <h2 className="mt-4 text-lg font-semibold">
          {filtered ? `No matching ${noun}` : `No ${noun} yet`}
        </h2>
        <p className="text-muted-foreground mt-2 text-sm leading-6">
          {filtered
            ? "Try another filter or clear the current selection."
            : `Create the first ${noun.replace(/s$/, "")} to start this collection.`}
        </p>
        <Button asChild className="mt-5">
          <Link href={filtered ? collectionHref : createHref}>
            {filtered ? "Clear filters" : `Create ${noun.replace(/s$/, "")}`}
          </Link>
        </Button>
      </div>
    </section>
  );
}
