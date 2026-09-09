import { MyTasks } from "@/features/work/my-tasks";
import { serverApi } from "@/lib/api/server";

export const dynamic = "force-dynamic";
const currentPersonId = "76a000000000000000000001";

export default async function MyTasksPage() {
  const [people, projects, taskPage] = await Promise.all([serverApi.listPeople(), serverApi.listProjects(), serverApi.listTasks({ assigneeId: currentPersonId, sort: "due-asc" })]);
  return <MyTasks person={people.data.find((person) => person.id === currentPersonId)!} projects={projects.data} tasks={taskPage.data} />;
}
