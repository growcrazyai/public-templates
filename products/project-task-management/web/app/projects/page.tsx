import { PageHeader } from "@/components/shell/page-header";
import { ProjectList } from "@/features/work/project-list";
import { serverApi } from "@/lib/api/server";

export const dynamic = "force-dynamic";

export default async function ProjectsPage() {
  const projects = await serverApi.listProjects();
  return <div className="space-y-7"><PageHeader eyebrow="Portfolio" title="Projects" description="Three active initiatives with ownership, scope, and progress visible at a glance." /><ProjectList projects={projects.data} /></div>;
}
