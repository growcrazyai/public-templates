import { redirect } from "next/navigation";
import { serverApi } from "@/lib/api/server";
export const dynamic = "force-dynamic";
const learnerId = "77a000000000000000000001";
export default async function CoursePlayerIndex({ params }: { params: Promise<{ slug: string }> }) { const { slug } = await params; const course = await serverApi.getCourse(slug); const [enrollments, progress] = await Promise.all([serverApi.listEnrollments(learnerId), serverApi.listProgress({ learnerId, courseId: course.data.id })]); const enrollment = enrollments.data.find((item) => item.courseId === course.data.id); if (!enrollment) redirect(`/courses/${slug}`); const lessons = course.data.modules.flatMap((item) => item.lessons); const next = lessons.find((item) => !progress.data[0]?.completedLessonIds.includes(item.id)) ?? lessons[0]!; redirect(`/learn/${slug}/${next.slug}`); }
