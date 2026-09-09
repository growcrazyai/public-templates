import Link from "next/link";
import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { ProjectBoard } from "@/features/work/project-board";
import { serverApi } from "@/lib/api/server";

export const dynamic = "force-dynamic";

export default async function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [project, taskPage, people] = await Promise.all([serverApi.getProject(id), serverApi.listTasks({ projectId: id, sort: "due-asc" }), serverApi.listPeople()]);
  return <div className="space-y-7"><PageHeader eyebrow="Project board" title={project.data.name} description={project.data.description} actions={<Button asChild><Link href={`/projects/${id}/tasks/new`}><Icon className="size-4" name="plus" />New task</Link></Button>} /><ProjectBoard people={people.data} project={project.data} tasks={taskPage.data} /></div>;
}
