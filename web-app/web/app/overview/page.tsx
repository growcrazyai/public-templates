import Link from "next/link";

import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { serverApi } from "@/lib/api/server";

export const dynamic = "force-dynamic";

export default async function OverviewPage() {
  const notes = await serverApi.listNotes({ q: "", sort: "updated-desc", page: 1 });
  const pinned = notes.data.filter((note) => note.pinned).length;
  return (
    <div className="space-y-8">
      <PageHeader eyebrow="Workspace" title="A calm place for working notes" description="Capture decisions, revisit context, and keep the most useful notes within reach." actions={<Button asChild><Link href="/examples/notes/new"><Icon className="size-4" name="plus" />New note</Link></Button>} />
      <section aria-label="Collection summary" className="grid gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-3">
        <div className="bg-surface p-5"><p className="text-sm text-muted-foreground">Total notes</p><p className="mt-3 text-3xl font-semibold">{notes.pageInfo.total}</p></div>
        <div className="bg-surface p-5"><p className="text-sm text-muted-foreground">Pinned on this page</p><p className="mt-3 text-3xl font-semibold">{pinned}</p></div>
        <div className="bg-surface p-5"><p className="text-sm text-muted-foreground">Pages</p><p className="mt-3 text-3xl font-semibold">{Math.ceil(notes.pageInfo.total / notes.pageInfo.pageSize)}</p></div>
      </section>
      <section className="rounded-xl border border-border bg-surface p-5 md:p-7">
        <p className="text-xs font-bold uppercase tracking-widest text-accent-strong">Continue working</p>
        <h2 className="mt-3 text-xl font-semibold">Recent notes</h2>
        <div className="mt-5 divide-y divide-border">
          {notes.data.slice(0, 4).map((note) => <Link className="flex min-h-14 items-center justify-between gap-4 py-3 hover:text-accent-strong" href={`/examples/notes/${note.id}`} key={note.id}><span className="truncate font-medium">{note.title}</span><Icon className="size-4 shrink-0" name="chevron" /></Link>)}
        </div>
      </section>
    </div>
  );
}
