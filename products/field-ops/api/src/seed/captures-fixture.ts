import type { Capture } from "../captures/schema.js";

export const capturesFixture: Capture[] = [
  {
    id: "67d000000000000000000001",
    jobId: "67a000000000000000000001",
    stepId: "67b0103".padEnd(24, "0"),
    userId: "67c000000000000000000001",
    note: "Plate is clear and matches the work order.",
    photo: {
      fileName: "equipment-plate.jpg",
      mimeType: "image/jpeg",
      size: 4,
    },
    createdAt: "2026-09-03T08:46:00.000Z",
  },
];
