import { notFound, redirect } from "next/navigation";
import { LessonPlayer } from "@/features/learning/lesson-player";
import { serverApi } from "@/lib/api/server";
export const dynamic = "force-dynamic";
const learnerId = "77a000000000000000000001";
export default async function LessonPage({ params }: { params: Promise<{ slug: string; lesson: string }> }) { const { slug, lesson: lessonSlug } = await params; const course = await serverApi.getCourse(slug); const [enrollments, progress] = await Promise.all([serverApi.listEnrollments(learnerId), serverApi.listProgress({ learnerId, courseId: course.data.id })]); const enrollment = enrollments.data.find((item) => item.courseId === course.data.id); if (!enrollment) redirect(`/courses/${slug}`); const lesson = course.data.modules.flatMap((item) => item.lessons).find((item) => item.slug === lessonSlug); if (!lesson || !progress.data[0]) notFound(); return <LessonPlayer course={course.data} enrollment={enrollment} lesson={lesson} progress={progress.data[0]} />; }
