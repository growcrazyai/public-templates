import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Input } from "@/components/ui/input";

import type { NotesQuery } from "./notes-table";

export function FilterBar({ query }: { query: NotesQuery }) {
  return (
    <form className="grid gap-3 rounded-xl border border-border bg-surface p-4 md:grid-cols-[minmax(12rem,1fr)_12rem_auto]" method="get">
      <div className="relative">
        <label className="sr-only" htmlFor="notes-search">Search notes</label>
        <Icon className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" name="search" />
        <Input className="pl-10" defaultValue={query.q} id="notes-search" maxLength={120} name="q" placeholder="Search title or body" />
      </div>
      <div>
        <label className="sr-only" htmlFor="notes-sort">Sort notes</label>
        <select className="control w-full" defaultValue={query.sort} id="notes-sort" name="sort">
          <option value="updated-desc">Recently updated</option>
          <option value="updated-asc">Oldest updated</option>
          <option value="title-asc">Title A to Z</option>
          <option value="title-desc">Title Z to A</option>
        </select>
      </div>
      <Button type="submit" variant="secondary">Apply</Button>
    </form>
  );
}
