import Link from "next/link";

import { Icon } from "@/components/ui/icon";
import type { components } from "@/lib/api/generated/schema";

type Note = components["schemas"]["Note"];
type PageInfo = components["schemas"]["PageInfo"];
export type NotesQuery = {
  q: string;
  sort: "updated-desc" | "updated-asc" | "title-asc" | "title-desc";
  page: number;
};

export function notesHref(query: NotesQuery, page: number) {
  const params = new URLSearchParams({ q: query.q, sort: query.sort, page: String(page) });
  return `/examples/notes?${params.toString()}`;
}

export function NotesTable({ notes, pageInfo, query }: { notes: Note[]; pageInfo: PageInfo; query: NotesQuery }) {
  return (
    <section aria-labelledby="notes-count" className="space-y-4">
      <div className="flex items-center justify-between gap-4 text-sm text-muted-foreground">
        <p id="notes-count">{pageInfo.total} notes</p>
        <p>
          Page {pageInfo.page} of {Math.max(1, Math.ceil(pageInfo.total / pageInfo.pageSize))}
        </p>
      </div>
      <div className="overflow-hidden rounded-xl border border-border bg-surface">
        <div className="hidden grid-cols-[minmax(0,1fr)_9rem_3rem] gap-4 border-b border-border px-5 py-3 text-xs font-semibold text-muted-foreground md:grid">
          <span>Note</span>
          <span>Updated</span>
          <span className="sr-only">Pinned</span>
        </div>
        <div className="divide-y divide-border">
          {notes.map((note) => (
            <article
              key={note.id}
              className="grid gap-2 px-4 py-4 transition-colors hover:bg-surface-raised md:grid-cols-[minmax(0,1fr)_9rem_3rem] md:items-center md:gap-4 md:px-5"
            >
              <div className="min-w-0">
                <Link className="font-semibold text-foreground hover:text-accent-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus" href={`/examples/notes/${note.id}`}>
                  {note.title}
                </Link>
                <p className="mt-1 line-clamp-2 max-w-2xl text-sm leading-6 text-muted-foreground">{note.body || "No body text"}</p>
              </div>
              <time className="text-sm text-muted-foreground" dateTime={note.updatedAt}>
                {new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" }).format(new Date(note.updatedAt))}
              </time>
              {note.pinned ? <span><Icon name="pin" className="size-4 text-accent-strong" /><span className="sr-only">Pinned</span></span> : <span />}
            </article>
          ))}
        </div>
      </div>
      <nav aria-label="Notes pages" className="flex justify-end gap-2">
        {pageInfo.page > 1 ? (
          <Link className="button-secondary" href={notesHref(query, pageInfo.page - 1)}>
            Previous page
          </Link>
        ) : null}
        {pageInfo.hasNext ? (
          <Link className="button-secondary" href={notesHref(query, pageInfo.page + 1)}>
            Next page
          </Link>
        ) : null}
      </nav>
    </section>
  );
}
