import { notFound } from "next/navigation";
import { PageHeader } from "@/components/shell/page-header";
import { CourseEditor } from "@/features/learning/course-editor";
import { serverApi } from "@/lib/api/server";
export const dynamic = "force-dynamic";
export default async function EditCoursePage({ params }: { params: Promise<{ id: string }> }) { const { id } = await params; const courses = await serverApi.listCourses(); const course = courses.data.find((item) => item.id === id); if (!course) notFound(); return <div className="space-y-7"><PageHeader eyebrow="Curriculum editor" title={course.title} description="Edit the published course summary and every ordered lesson without changing its route." /><CourseEditor course={course} /></div>; }
