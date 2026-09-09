import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ToastProvider } from "@/components/ui/toast";
import { CourseDetail } from "@/features/learning/course-detail";
import { CourseEditor } from "@/features/learning/course-editor";
import { LessonPlayer } from "@/features/learning/lesson-player";
import { type Course, type CourseProgress, type Enrollment, type Learner } from "@/lib/api/client";

const learner: Learner = { id: "77a000000000000000000001", name: "Mara Ellison", email: "mara@example.test", initials: "ME", color: "sage" };
const course: Course = { id: "77d000000000000000000001", slug: "decision-ready", title: "Decision-ready meetings", summary: "Design meetings that produce a clear decision and durable record.", level: "intermediate", durationMinutes: 24, published: true, updatedAt: "2026-09-02T10:00:00.000Z", modules: [{ id: "77b000000000000000000001", title: "Frame the decision", lessons: [{ id: "77c000000000000000000001", slug: "name-the-decision", title: "Name the decision", summary: "Turn a broad topic into a choice.", body: "Name the actor, choice, and deadline.\n\nWrite one sentence that the decision owner can answer.", durationMinutes: 8 }, { id: "77c000000000000000000002", slug: "choose-the-owner", title: "Choose the owner", summary: "Separate advice from accountability.", body: "The owner listens to advice and accepts the consequence.\n\nState the role before invitations go out.", durationMinutes: 8 }] }] };
const enrollment: Enrollment = { id: "77e000000000000000000001", courseId: course.id, learnerId: learner.id, enrolledAt: "2026-08-20T09:00:00.000Z" };
const progress: CourseProgress = { enrollmentId: enrollment.id, courseId: course.id, learnerId: learner.id, completedLessonIds: [], completedCount: 0, totalLessons: 2, percent: 0, updatedAt: enrollment.enrolledAt };
const wrap = (node: React.ReactNode) => render(<ToastProvider>{node}</ToastProvider>);
afterEach(() => vi.restoreAllMocks());

describe("course learning", () => {
  it("enrolls a learner and presents a duplicate conflict without losing the syllabus", async () => {
    const user = userEvent.setup(); vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(new Response(JSON.stringify({ data: enrollment }), { status: 201, headers: { "content-type": "application/json" } }));
    wrap(<CourseDetail course={course} enrolled={false} learner={learner} />); await user.click(screen.getByRole("button", { name: "Enroll in course" }));
    await screen.findByText("Enrollment confirmed"); expect(screen.getByText("Frame the decision")).toBeInTheDocument();

    vi.mocked(fetch).mockResolvedValueOnce(new Response(JSON.stringify({ error: { code: "ALREADY_ENROLLED", message: "This learner is already enrolled in the course.", requestId: "req-1" } }), { status: 409, headers: { "content-type": "application/json" } }));
    wrap(<CourseDetail course={course} enrolled={false} learner={learner} />); const buttons = screen.getAllByRole("button", { name: "Enroll in course" }); await user.click(buttons.at(-1)!);
    expect(await screen.findByRole("alert")).toHaveTextContent("already enrolled");
  });

  it("marks the current lesson complete and keeps previous and next navigation mounted", async () => {
    const user = userEvent.setup(); const updated = { ...progress, completedLessonIds: [course.modules[0]!.lessons[0]!.id], completedCount: 1, percent: 50 };
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(new Response(JSON.stringify({ data: updated }), { status: 200, headers: { "content-type": "application/json" } }));
    wrap(<LessonPlayer course={course} enrollment={enrollment} lesson={course.modules[0]!.lessons[0]!} progress={progress} />);
    expect(screen.getByRole("link", { name: "Choose the owner" })).toBeInTheDocument(); await user.click(screen.getByRole("button", { name: "Mark lesson complete" }));
    await waitFor(() => expect(screen.getByText("1 of 2 lessons complete")).toBeInTheDocument()); expect(screen.getByRole("button", { name: "Lesson complete" })).toBeDisabled();
  });

  it("saves edited lesson content through the same-origin author API", async () => {
    const user = userEvent.setup(); vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(new Response(JSON.stringify({ data: course }), { status: 200, headers: { "content-type": "application/json" } }));
    wrap(<CourseEditor course={course} />); const title = screen.getByLabelText("Lesson 1 title"); await user.clear(title); await user.type(title, "Frame the decision before the invitation"); await user.click(screen.getByRole("button", { name: "Save course" }));
    await screen.findByText("Course saved"); expect(fetch).toHaveBeenCalledWith(`/api/courses/${course.id}/content`, expect.objectContaining({ method: "PATCH" }));
  });
});
