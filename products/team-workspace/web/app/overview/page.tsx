import Link from "next/link";

import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { serverApi } from "@/lib/api/server";

export const dynamic = "force-dynamic";

export default async function OverviewPage() {
  const userId = "67a000000000000000000001";
  const projects = await serverApi.listProjects(userId);
  const noteGroups = await Promise.all(projects.data.map((project) => serverApi.listSharedNotes(project.id, userId)));
  const sharedNotes = noteGroups.flatMap((group) => group.data);
  return (
    <div className="space-y-8">
      <PageHeader eyebrow="Team workspace" title="One room for the decisions in motion" description="Return to shared project notes, see who is present, and resolve competing revisions without losing a draft." actions={<Button asChild><Link href="/projects"><Icon className="size-4" name="users" />Open projects</Link></Button>} />
      <section aria-label="Collection summary" className="grid gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-3">
        <div className="bg-surface p-5"><p className="text-sm text-muted-foreground">Projects</p><p className="mt-3 text-3xl font-semibold">{projects.data.length}</p></div>
        <div className="bg-surface p-5"><p className="text-sm text-muted-foreground">Shared notes</p><p className="mt-3 text-3xl font-semibold">{sharedNotes.length}</p></div>
        <div className="bg-surface p-5"><p className="text-sm text-muted-foreground">Demo collaborators</p><p className="mt-3 text-3xl font-semibold">2</p></div>
      </section>
      <section className="rounded-xl border border-border bg-surface p-5 md:p-7">
        <p className="text-xs font-bold uppercase tracking-widest text-accent-strong">Continue working</p>
        <h2 className="mt-3 text-xl font-semibold">Recently active shared notes</h2>
        <div className="mt-5 divide-y divide-border">
          {sharedNotes.toSorted((left, right) => right.updatedAt.localeCompare(left.updatedAt)).slice(0, 4).map((note) => <Link className="flex min-h-14 items-center justify-between gap-4 py-3 hover:text-accent-strong" href={`/projects/${note.projectId}/notes/${note.id}?user=${userId}`} key={note.id}><span className="min-w-0"><span className="block truncate font-medium">{note.title}</span><span className="mt-1 block text-xs text-muted-foreground">Revision {note.revision}</span></span><Icon className="size-4 shrink-0" name="chevron" /></Link>)}
        </div>
      </section>
    </div>
  );
}
