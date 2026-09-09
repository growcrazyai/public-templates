import { PageHeader } from "@/components/shell/page-header";
import { TaskDetail } from "@/features/work/task-detail";
import { serverApi } from "@/lib/api/server";

export const dynamic = "force-dynamic";

export default async function TaskPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const task = await serverApi.getTask(id);
  const [project, people, comments] = await Promise.all([serverApi.getProject(task.data.projectId), serverApi.listPeople(), serverApi.listComments({ taskId: id })]);
  return <div className="space-y-7"><PageHeader eyebrow="Task record" title="Work, context, and decisions" description="The task stays mounted while its project history grows." /><TaskDetail comments={comments.data} people={people.data} project={project.data} task={task.data} /></div>;
}
