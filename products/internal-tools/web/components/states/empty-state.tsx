import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";

export function EmptyState({ filtered = false }: { filtered?: boolean }) {
  return (
    <section className="grid min-h-72 place-items-center rounded-xl border border-dashed border-border bg-surface p-8 text-center">
      <div className="max-w-sm">
        <Icon name="file" className="mx-auto size-7 text-muted-foreground" />
        <h2 className="mt-4 text-lg font-semibold">{filtered ? "No matching notes" : "No notes yet"}</h2>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">{filtered ? "Try a shorter search or clear the current filters." : "Create the first note to start this collection."}</p>
        <Button asChild className="mt-5"><Link href={filtered ? "/examples/notes" : "/examples/notes/new"}>{filtered ? "Clear filters" : "Create note"}</Link></Button>
      </div>
    </section>
  );
}
