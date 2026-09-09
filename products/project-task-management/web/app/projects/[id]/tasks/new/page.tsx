import { PageHeader } from "@/components/shell/page-header";
import { TaskForm } from "@/features/work/task-form";
import { serverApi } from "@/lib/api/server";

export const dynamic = "force-dynamic";

export default async function NewTaskPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [project, people] = await Promise.all([serverApi.getProject(id), serverApi.listPeople()]);
  return <div className="space-y-7"><PageHeader eyebrow="New task" title={`Add work to ${project.data.name}`} description="Define the owner, priority, and due date before the task reaches the board." /><TaskForm people={people.data} project={project.data} /></div>;
}
