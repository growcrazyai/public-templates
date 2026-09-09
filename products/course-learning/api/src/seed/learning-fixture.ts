import type { Course, CourseModule, Learner } from "../courses/schema.js";
import type { Enrollment } from "../enrollments/schema.js";
import type { ProgressRecord } from "../progress/schema.js";

export const learners: Learner[] = [
  { id: oid(0x77a000000000000000000001n), name: "Mara Ellison", email: "mara@example.test", initials: "ME", color: "sage" },
  { id: oid(0x77a000000000000000000002n), name: "Dev Shah", email: "dev@example.test", initials: "DS", color: "clay" },
  { id: oid(0x77a000000000000000000003n), name: "Nia Brooks", email: "nia@example.test", initials: "NB", color: "blue" },
];

let lessonSequence = 0; let moduleSequence = 0;
function lesson(title: string, summary: string, core: string, durationMinutes = 8) { lessonSequence += 1; return { id: oid(0x77c000000000000000000000n + BigInt(lessonSequence)), slug: title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, ""), title, summary, body: `${core}\n\nPause with a current meeting from your calendar. Write one sentence you can use, name the person who must respond, and decide what evidence would change the next step. Keep this note beside the invitation so the method becomes part of the actual work.`, durationMinutes }; }
function module(title: string, lessons: ReturnType<typeof lesson>[]): CourseModule { moduleSequence += 1; return { id: oid(0x77b000000000000000000000n + BigInt(moduleSequence)), title, lessons }; }

const meetingModules = [
  module("Frame the decision", [
    lesson("Name the decision", "Turn a broad topic into a decision someone can make.", "A useful meeting begins with a decision statement, not a topic label. Name the actor, the choice, and the deadline in one line. If the sentence cannot be answered, narrow it until the group knows what done means."),
    lesson("Choose the decision owner", "Separate advice from final accountability.", "The decision owner listens to the room and accepts the consequence of the call. State that role before invitations go out. Contributors can then prepare evidence without mistaking attendance for shared veto power."),
    lesson("Set evidence thresholds", "Agree on what must be known before the room meets.", "List the two or three facts that could materially change the choice. Give each fact a source and a cutoff time. Everything else belongs in background reading or a later investigation, not in the live decision window."),
    lesson("Write the invitation", "Make preparation and expected output explicit.", "Lead with the decision sentence, owner, and end time. Then assign preparation by name and link only the source material needed for the call. A recipient should know why they are present before opening the calendar event."),
  ]),
  module("Shape the room", [
    lesson("Invite by contribution", "Build the smallest group that contains the needed evidence.", "For each attendee, finish the phrase: this person is here to provide. Remove observers who have no named contribution and offer them the written outcome instead. A smaller room gives every voice a clear reason to speak."),
    lesson("Design the agenda backwards", "Allocate time from the required decision back to context.", "Reserve the final third for options, objections, and the explicit call. Place evidence before debate and keep status updates outside the session. Backward planning protects the decision from being crowded out by presentation."),
    lesson("Surface disagreement early", "Collect objections before positions harden in the room.", "Ask contributors to submit the strongest risk or counterexample with their preparation. Cluster repeated objections and put the material ones near the start. People engage more honestly when disagreement is expected rather than treated as disruption."),
    lesson("Prepare the decision record", "Open a durable record before discussion begins.", "Create headings for context, options, evidence, decision, owner, and review date. Share the record on screen and write into it as the room converges. The artifact becomes the meeting's output, not a reconstruction made hours later."),
  ]),
  module("Facilitate the choice", [
    lesson("Open with the contract", "Restate the purpose, roles, and time boundary.", "Use the first minute to name the decision, owner, contributors, and scheduled finish. Confirm whether any new constraint changes the contract. This short reset prevents the room from drifting toward a different problem."),
    lesson("Move from facts to options", "Keep evidence review distinct from advocacy.", "First ask what the evidence says and where confidence is weak. Only then compare options against the agreed thresholds. Separating these moves makes it easier to challenge an interpretation without turning the exchange into a contest of preferences."),
    lesson("Test the leading option", "Invite the strongest practical objection before deciding.", "Ask one contributor to argue why the leading option could fail and another to name the earliest warning signal. Resolve only objections that change the choice. Record the rest as monitored risks with an owner."),
    lesson("Call the decision", "Make the owner state the choice and immediate consequence.", "The owner should say the selected option, why it cleared the threshold, and what begins next. If the call is deferred, name the missing evidence, its owner, and a new deadline. Ambiguous endings create invisible rework."),
  ]),
  module("Close the loop", [
    lesson("Assign the first actions", "Translate the decision into named, dated work.", "Capture only the first actions needed to make the decision real. Each action gets one owner and a date, even when several people contribute. Read the assignments aloud so silence cannot be mistaken for commitment."),
    lesson("Publish the record", "Send a concise outcome to attendees and affected colleagues.", "Within the working day, publish the decision sentence, rationale, material risks, and first actions. Link the complete record for detail. People who did not attend should be able to act without requesting a second meeting."),
    lesson("Set a review trigger", "Choose when evidence should reopen the decision.", "Use a date, metric threshold, or external event as the review trigger. Avoid vague promises to revisit later. A visible trigger lets the team commit now while preserving a rational path for changing course."),
    lesson("Improve the next meeting", "Use one observable signal to refine the process.", "Ask whether the decision was clear, whether the right evidence arrived, and whether every attendee contributed. Choose one adjustment for the next session rather than collecting a long retrospective list that nobody applies."),
  ]),
];

const feedbackModules = [module("Prepare useful feedback", [lesson("Describe the observed work", "Start from evidence rather than character.", "Quote the artifact, action, or result you observed and locate it in time. Neutral description gives both people the same starting point before interpretation."), lesson("Explain the effect", "Connect the observation to a concrete consequence.", "Name who or what was affected and how. Keep the chain short enough that the recipient can verify it, then distinguish known impact from your assumption."), lesson("Make a workable request", "Ask for a specific next behavior.", "A useful request describes an action the person can take in a recognizable situation. Invite their view and agree how both of you will notice progress." )]), module("Hold the conversation", [lesson("Open with intent", "State why the conversation matters.", "Name the shared outcome you want to protect and ask whether now is a workable moment. Clear intent reduces the need to guess at hidden judgment."), lesson("Listen for context", "Test the story behind the result.", "Ask what constraints, tradeoffs, or information shaped the work. Reflect the answer before adding your recommendation so context can genuinely alter the plan."), lesson("Agree the follow-up", "Leave with one next action and a check-in.", "Summarize what each person will do and set a proportionate review point. A brief written note prevents two reasonable memories from becoming different commitments." )])];
const writingModules = [module("Find the argument", [lesson("Identify the reader's decision", "Write toward the action the reader must take.", "Name the reader, their decision, and the evidence they need. Remove background that does not change that decision, even when the research was expensive."), lesson("Build an evidence spine", "Order facts so each supports the next claim.", "Place the governing claim first, then arrange evidence from decisive to supporting. Use headings that state conclusions instead of merely naming topics." )]), module("Edit for use", [lesson("Cut the warm-up", "Reach the material point in the opening lines.", "Delete throat-clearing and move the main claim to the first paragraph. Give context after the reader knows why it matters."), lesson("Test every sentence", "Make each sentence earn its place.", "Check whether a sentence adds evidence, explains consequence, or guides action. Combine repetition and replace abstract nouns with the people and actions involved." )])];

export const courses: Course[] = [
  { id: oid(0x77d000000000000000000001n), slug: "facilitate-decision-ready-meetings", title: "Facilitate decision-ready meetings", summary: "Design and lead meetings that produce a clear decision, owned actions, and a durable record.", level: "intermediate", durationMinutes: 142, published: true, modules: meetingModules, updatedAt: "2026-09-02T10:00:00.000Z" },
  { id: oid(0x77d000000000000000000002n), slug: "feedback-people-can-use", title: "Feedback people can use", summary: "Prepare evidence-based feedback, hold a candid conversation, and agree a useful follow-up.", level: "beginner", durationMinutes: 54, published: true, modules: feedbackModules, updatedAt: "2026-08-28T10:00:00.000Z" },
  { id: oid(0x77d000000000000000000003n), slug: "write-briefs-that-move-work", title: "Write briefs that move work", summary: "Turn research into a direct argument that helps a specific reader make a sound decision.", level: "intermediate", durationMinutes: 38, published: true, modules: writingModules, updatedAt: "2026-08-24T10:00:00.000Z" },
];

export const enrollments: Enrollment[] = [
  { id: oid(0x77e000000000000000000001n), courseId: courses[0]!.id, learnerId: learners[0]!.id, enrolledAt: "2026-08-20T09:00:00.000Z" },
  { id: oid(0x77e000000000000000000002n), courseId: courses[0]!.id, learnerId: learners[1]!.id, enrolledAt: "2026-08-26T09:00:00.000Z" },
  { id: oid(0x77e000000000000000000003n), courseId: courses[1]!.id, learnerId: learners[1]!.id, enrolledAt: "2026-08-18T09:00:00.000Z" },
  { id: oid(0x77e000000000000000000004n), courseId: courses[2]!.id, learnerId: learners[2]!.id, enrolledAt: "2026-08-12T09:00:00.000Z" },
];
const firstLessons = courses[0]!.modules.flatMap((item) => item.lessons);
const completedCourse = courses[2]!.modules.flatMap((item) => item.lessons);
export const progressRecords: ProgressRecord[] = [
  { enrollmentId: enrollments[0]!.id, completedLessonIds: firstLessons.slice(0, 5).map((item) => item.id), updatedAt: "2026-09-02T11:00:00.000Z" },
  { enrollmentId: enrollments[1]!.id, completedLessonIds: firstLessons.slice(0, 1).map((item) => item.id), updatedAt: "2026-08-29T11:00:00.000Z" },
  { enrollmentId: enrollments[2]!.id, completedLessonIds: courses[1]!.modules[0]!.lessons.map((item) => item.id), updatedAt: "2026-09-01T11:00:00.000Z" },
  { enrollmentId: enrollments[3]!.id, completedLessonIds: completedCourse.map((item) => item.id), updatedAt: "2026-08-30T11:00:00.000Z", completedAt: "2026-08-30T11:00:00.000Z" },
];
export const learningFixture = { revision: 1, courses, learners, enrollments, progressRecords };
function oid(value: bigint) { return value.toString(16).padStart(24, "0"); }
