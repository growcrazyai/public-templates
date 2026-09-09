import { CourseDetail } from "@/features/learning/course-detail";
import { serverApi } from "@/lib/api/server";
export const dynamic = "force-dynamic";
const learnerId = "77a000000000000000000001";
export default async function CoursePage({ params }: { params: Promise<{ slug: string }> }) { const { slug } = await params; const [course, learners, enrollments] = await Promise.all([serverApi.getCourse(slug), serverApi.listLearners(), serverApi.listEnrollments(learnerId)]); return <CourseDetail course={course.data} enrolled={enrollments.data.some((item) => item.courseId === course.data.id)} learner={learners.data.find((item) => item.id === learnerId)!} />; }
