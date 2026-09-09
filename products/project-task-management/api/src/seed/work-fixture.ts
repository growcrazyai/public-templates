import type { Comment } from "../comments/schema.js";
import type { Person, Project } from "../projects/schema.js";
import type { Task } from "../tasks/schema.js";

export const people: Person[] = [
  { id: "76a000000000000000000001", name: "Inez Moore", email: "inez@example.test", initials: "IM", color: "sage" },
  { id: "76a000000000000000000002", name: "Samir Patel", email: "samir@example.test", initials: "SP", color: "clay" },
  { id: "76a000000000000000000003", name: "June Kim", email: "june@example.test", initials: "JK", color: "blue" },
  { id: "76a000000000000000000004", name: "Theo Grant", email: "theo@example.test", initials: "TG", color: "gold" },
];
const projectRows = [
  ["Launch calendar", "Coordinate the public release, support coverage, and final publishing sequence.", "clay"],
  ["Help center refresh", "Rewrite high-traffic guidance and verify every path against the current product.", "sage"],
  ["Mobile field trial", "Prepare devices, train the field team, and close issues from the two-week trial.", "blue"],
] as const;
const taskRows = [
  "Confirm launch-day support rota", "Approve release email proof", "Rehearse rollback checklist", "Publish customer migration note", "Close legal copy review", "Verify status-page contacts", "Prepare launch metrics sheet", "Schedule partner briefing", "Audit top search queries", "Rewrite account recovery guide", "Capture new billing screenshots", "Test every help-center redirect", "Review translated quick starts", "Tag articles by owner", "Resolve broken anchor links", "Draft field device checklist", "Assign trial support pairs", "Load offline route maps", "Confirm depot collection window", "Test low-signal sync recovery", "Record safety briefing", "Prepare incident call sheet", "Replace two worn cases", "Review day-one field notes", "Triage sync timeout report", "Publish trial midpoint summary", "Return spare devices", "Archive resolved trial issues",
] as const;
const statuses = ["todo", "in-progress", "blocked", "done"] as const;
const priorities = ["medium", "high", "urgent", "low"] as const;
const dueDates = ["2026-08-29", "2026-09-03", "2026-09-04", "2026-09-07", "2026-09-12", "2026-08-31", "2026-09-03"] as const;
const descriptions = ["Name the owner, confirm the handoff window, and leave the fallback path beside the primary plan.", "Compare the latest proof with the approved source and record any difference before publishing.", "Run the full sequence with the people who will act on it and capture the decision at each stop.", "Verify the current behavior on a real device and add the result to the shared task record."] as const;
const commentBodies = ["The first review is complete; two wording changes remain before approval.", "I checked this on the trial device and added the exact failure time to the task.", "The owner confirmed the handoff window and the backup is now on the calendar.", "This is ready for one final check against the published source."] as const;
export const tasks: Task[] = taskRows.map((title, index) => ({ id: objectId(0x76c000000000000000000000n + BigInt(index + 1)), projectId: objectId(0x76b000000000000000000000n + BigInt((index % 3) + 1)), title, description: descriptions[index % descriptions.length]!, status: statuses[index % statuses.length]!, priority: priorities[(index * 3) % priorities.length]!, assigneeId: people[index % people.length]!.id, dueDate: dueDates[index % dueDates.length]!, createdAt: `2026-08-${String((index % 20) + 10).padStart(2, "0")}T09:00:00.000Z`, updatedAt: `2026-09-0${(index % 3) + 1}T09:00:00.000Z` }));
export const projects: Project[] = projectRows.map(([name, description, color], index) => { const id = objectId(0x76b000000000000000000000n + BigInt(index + 1)); const assigned = tasks.filter((task) => task.projectId === id); return { id, name, description, color, taskCount: assigned.length, doneCount: assigned.filter((task) => task.status === "done").length, createdAt: "2026-08-10T09:00:00.000Z" }; });
export const comments: Comment[] = Array.from({ length: 15 }, (_, index) => ({ id: objectId(0x76d000000000000000000000n + BigInt(index + 1)), taskId: tasks[index % 8]!.id, authorId: people[(index + 1) % people.length]!.id, body: commentBodies[index % commentBodies.length]!, createdAt: `2026-09-0${(index % 3) + 1}T${String(10 + (index % 8)).padStart(2, "0")}:00:00.000Z` }));
export const workFixture = { revision: 1, projects, tasks, people, comments };
function objectId(value: bigint) { return value.toString(16).padStart(24, "0"); }
