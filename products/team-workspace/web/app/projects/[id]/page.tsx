import Link from "next/link";

import { PageHeader } from "@/components/shell/page-header";
import { Icon } from "@/components/ui/icon";
import { serverApi } from "@/lib/api/server";

export const dynamic = "force-dynamic";

export default async function ProjectPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ user?: string }> }) {
  const { id } = await params;
  const userId = (await searchParams).user ?? "67a000000000000000000001";
  const notes = await serverApi.listSharedNotes(id, userId);
  return <div className="space-y-8"><PageHeader eyebrow="Project room" title="Shared notes" description="Choose a note to join its live room with the selected member permission." />
    <section className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface">{notes.data.map((note) => <Link className="flex items-center justify-between gap-4 p-5 hover:bg-surface-raised" href={`/projects/${id}/notes/${note.id}?user=${userId}`} key={note.id}><span className="min-w-0"><span className="block truncate font-medium">{note.title}</span><span className="mt-1 block text-xs text-muted-foreground">Revision {note.revision} · {note.content.length} characters</span></span><Icon className="size-4 shrink-0" name="chevron" /></Link>)}</section>
  </div>;
}
