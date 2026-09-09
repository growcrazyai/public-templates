import { PageHeader } from "@/components/shell/page-header";
import { CourseCatalog } from "@/features/learning/course-catalog";
import { serverApi } from "@/lib/api/server";
export const dynamic = "force-dynamic";
export default async function CoursesPage() { const courses = await serverApi.listCourses(); return <div className="space-y-7"><PageHeader eyebrow="Course catalog" title="Learn through useful practice" description="Three focused courses turn facilitation, feedback, and writing methods into work you can apply today." /><CourseCatalog courses={courses.data} /></div>; }
