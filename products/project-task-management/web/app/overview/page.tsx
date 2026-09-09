import Link from "next/link";
import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { serverApi } from "@/lib/api/server";

export const dynamic = "force-dynamic";
const statuses = [{ value: "todo", label: "To do" }, { value: "in-progress", label: "In progress" }, { value: "blocked", label: "Blocked" }, { value: "done", label: "Done" }] as const;

export default async function OverviewPage() {
  const [projects, due, recent, ...counts] = await Promise.all([serverApi.listProjects(), serverApi.listTasks({ sort: "due-asc" }), serverApi.listTasks({ sort: "updated-desc" }), ...statuses.map(({ value }) => serverApi.listTasks({ status: value }))]);
  const dueSoon = due.data.filter((task) => task.status !== "done").slice(0, 5);
  const projectName = (id: string) => projects.data.find((project) => project.id === id)?.name ?? "Project";
  return <div className="space-y-8">
    <PageHeader eyebrow="Workspace pulse" title="Make the next handoff obvious" description="See open work by status, the dates drawing closest, and the tasks that changed most recently." actions={<Button asChild><Link href="/projects"><Icon className="size-4" name="projects" />Open projects</Link></Button>} />
    <section aria-label="Open work by status" className="grid gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-2 xl:grid-cols-4">
      {statuses.map((status, index) => <div className="bg-surface p-5" key={status.value}><p className="text-sm text-muted-foreground">{status.label}</p><p className="mt-3 text-3xl font-semibold">{counts[index]!.pageInfo.total}</p></div>)}
    </section>
    <div className="grid gap-7 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <section className="rounded-xl border border-border bg-surface p-5 md:p-7"><p className="text-xs font-bold uppercase tracking-widest text-accent-strong">Time-sensitive</p><h2 className="mt-3 text-xl font-semibold">Due soon</h2><div className="mt-5 divide-y divide-border">{dueSoon.map((task) => <Link className="flex items-center justify-between gap-4 py-4 hover:text-accent-strong" href={`/tasks/${task.id}`} key={task.id}><span><strong className="block text-sm">{task.title}</strong><span className="mt-1 block text-xs text-muted-foreground">{projectName(task.projectId)} · {task.priority}</span></span><time className="shrink-0 text-xs font-semibold">{task.dueDate}</time></Link>)}</div></section>
      <section className="rounded-xl border border-border bg-surface p-5 md:p-7"><p className="text-xs font-bold uppercase tracking-widest text-accent-strong">Latest movement</p><h2 className="mt-3 text-xl font-semibold">Recent activity</h2><div className="mt-5 divide-y divide-border">{recent.data.slice(0, 5).map((task) => <Link className="flex items-center justify-between gap-4 py-4 hover:text-accent-strong" href={`/tasks/${task.id}`} key={task.id}><span><strong className="block text-sm">{task.title}</strong><span className="mt-1 block text-xs capitalize text-muted-foreground">{projectName(task.projectId)} · {task.status}</span></span><Icon className="size-4 shrink-0" name="chevron" /></Link>)}</div></section>
    </div>
  </div>;
}
