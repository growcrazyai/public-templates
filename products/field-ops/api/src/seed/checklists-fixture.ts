import type { ChecklistStep } from "../checklists/schema.js";
import { fieldUsers, jobsFixture } from "./jobs-fixture.js";

const counts = [5, 6, 7, 8, 10, 12];
const titles = [
  "Confirm safe access",
  "Record meter value",
  "Photograph equipment plate",
  "Check isolation label",
  "Inspect visible pipework",
  "Record outlet pressure",
  "Photograph completed work",
  "Clear work area",
  "Confirm alarm panel",
  "Record final reading",
  "Check enclosure lock",
  "Close site gate",
];
const kinds: ChecklistStep["kind"][] = ["check", "value", "photo-slot"];

export const checklistStepsFixture: ChecklistStep[] = jobsFixture.flatMap(
  (job, jobIndex) =>
    Array.from({ length: counts[jobIndex]! }, (_, stepIndex) => {
      const offlineCompleted = jobIndex === 0 && stepIndex === 1;
      const failedSync = jobIndex === 1 && stepIndex === 0;
      return {
        id: `67b${String(jobIndex + 1).padStart(2, "0")}${String(stepIndex + 1).padStart(2, "0")}`.padEnd(
          24,
          "0",
        ),
        jobId: job.id,
        position: stepIndex + 1,
        title: titles[stepIndex]!,
        kind: kinds[stepIndex % kinds.length]!,
        value: offlineCompleted ? "4.8 bar" : null,
        completedAt: offlineCompleted ? "2026-09-03T08:42:00.000Z" : null,
        completedBy: offlineCompleted ? fieldUsers[0].id : null,
        syncState: offlineCompleted
          ? "pending"
          : failedSync
            ? "failed"
            : "synced",
      };
    }),
);
