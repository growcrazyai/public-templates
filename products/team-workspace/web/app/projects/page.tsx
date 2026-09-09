import Link from "next/link";

import { PageHeader } from "@/components/shell/page-header";
import { Icon } from "@/components/ui/icon";
import { serverApi } from "@/lib/api/server";

export const dynamic = "force-dynamic";
const users = [{ id: "67a000000000000000000001", name: "Ada Morgan" }, { id: "67a000000000000000000002", name: "Lin Chen" }];

export default async function ProjectsPage({ searchParams }: { searchParams: Promise<{ user?: string }> }) {
  const selected = (await searchParams).user ?? users[0]!.id;
  const projects = await serverApi.listProjects(selected);
  return <div className="space-y-8"><PageHeader eyebrow="Team workspace" title="Shared projects" description="Open a project as either demo member to exercise editor and viewer permissions." />
    <nav aria-label="Demo member" className="flex flex-wrap gap-2">{users.map((user) => <Link className={`button-secondary ${selected === user.id ? "border-accent text-accent-strong" : ""}`} href={`/projects?user=${user.id}`} key={user.id}>Work as {user.name}</Link>)}</nav>
    <section className="grid gap-4 md:grid-cols-2">{projects.data.map((project) => <Link className="group rounded-xl border border-border bg-surface p-6 hover:bg-surface-raised" href={`/projects/${project.id}?user=${selected}`} key={project.id}><p className="text-xs font-bold uppercase tracking-widest text-accent-strong">{project.memberships.find((member) => member.userId === selected)?.permission}</p><h2 className="mt-3 text-xl font-semibold">{project.name}</h2><p className="mt-2 text-sm leading-6 text-muted-foreground">{project.description}</p><span className="mt-6 flex items-center gap-2 text-sm font-semibold">Open project <Icon className="size-4" name="chevron" /></span></Link>)}</section>
  </div>;
}
