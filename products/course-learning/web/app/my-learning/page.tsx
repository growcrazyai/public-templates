import { LearningHome } from "@/features/learning/learning-home";
import { serverApi } from "@/lib/api/server";
export const dynamic = "force-dynamic";
const learnerId = "77a000000000000000000001";
export default async function MyLearningPage() { const [courses, learners, progress] = await Promise.all([serverApi.listCourses(), serverApi.listLearners(), serverApi.listProgress({ learnerId })]); return <LearningHome courses={courses.data} learner={learners.data.find((item) => item.id === learnerId)!} progress={progress.data} />; }
