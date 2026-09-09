import { PageHeader } from "@/components/shell/page-header";
import { TeachList } from "@/features/learning/teach-list";
import { serverApi } from "@/lib/api/server";
export const dynamic = "force-dynamic";
export default async function TeachCoursesPage() { const courses = await serverApi.listCourses(); return <div className="space-y-7"><PageHeader eyebrow="Author console" title="Courses" description="Review published curricula and open the complete module and lesson editor." /><TeachList courses={courses.data} /></div>; }
