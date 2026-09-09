import AsyncStorage from "@react-native-async-storage/async-storage";
import * as ImagePicker from "expo-image-picker";
import { onlineManager } from "@tanstack/react-query";
import { render, userEvent, waitFor } from "@testing-library/react-native";

import { StepCapture } from "@/features/jobs/step-capture";
import {
  JobsDataProvider,
  outboxPayload,
  stepSyncState,
  type OutboxEntry,
} from "@/features/jobs/use-jobs";
import type { ChecklistStep, Job } from "@/lib/api/client";

jest.mock("expo-image-picker", () => ({
  requestCameraPermissionsAsync: jest.fn(),
  launchCameraAsync: jest.fn(),
}));

const job: Job = {
  id: "67a000000000000000000001",
  site: "Riverside pump room",
  address: "14 Mill Lane",
  windowStart: "2026-09-03T08:00:00.000Z",
  windowEnd: "2026-09-03T10:00:00.000Z",
  status: "in-progress",
  assigneeId: "67c000000000000000000001",
  assigneeName: "Mara Singh",
  updatedAt: "2026-09-03T08:20:00.000Z",
};
const step: ChecklistStep = {
  id: "67b010100000000000000000",
  jobId: job.id,
  position: 1,
  title: "Confirm safe access",
  kind: "photo-slot",
  value: null,
  completedAt: null,
  completedBy: null,
  syncState: "synced",
};

test("the latest outbox entry owns a step's visible sync state", () => {
  const base: OutboxEntry = {
    id: "first",
    jobId: job.id,
    stepId: step.id,
    stepTitle: step.title,
    capture: null,
    completed: true,
    value: null,
    assigneeId: job.assigneeId,
    queuedAt: "2026-09-03T08:30:00.000Z",
    status: "pending",
    message: null,
  };
  expect(stepSyncState(step, [base, { ...base, id: "second", status: "failed" }])).toBe("failed");
  expect(outboxPayload(base)).toEqual({
    completed: true,
    value: null,
    assigneeId: job.assigneeId,
    queuedAt: "2026-09-03T08:30:00.000Z",
  });
});

test("capture validation preserves the form until a photo is present", async () => {
  const view = await render(
    <JobsDataProvider>
      <StepCapture job={job} step={step} onSaved={jest.fn()} />
    </JobsDataProvider>,
  );
  await userEvent.type(view.getByLabelText("Field note"), "Valve label is worn.");
  await userEvent.press(view.getByRole("button", { name: "Save capture" }));
  expect(view.getByRole("alert")).toHaveTextContent("Take a JPEG or PNG photo before saving.");
  expect(view.getByDisplayValue("Valve label is worn.")).toBeOnTheScreen();
});

test("a photo-slot capture persists in the outbox while offline", async () => {
  onlineManager.setOnline(false);
  jest.mocked(ImagePicker.requestCameraPermissionsAsync).mockResolvedValue({
    granted: true,
  } as ImagePicker.PermissionResponse);
  jest.mocked(ImagePicker.launchCameraAsync).mockResolvedValue({
    canceled: false,
    assets: [
      {
        uri: "file:///field-capture.jpg",
        fileName: "field-capture.jpg",
        mimeType: "image/jpeg",
      },
    ],
  } as ImagePicker.ImagePickerResult);
  const onSaved = jest.fn();
  const view = await render(
    <JobsDataProvider>
      <StepCapture job={job} step={step} onSaved={onSaved} />
    </JobsDataProvider>,
  );

  await userEvent.press(view.getByRole("button", { name: "Take photo" }));
  await userEvent.type(view.getByLabelText("Field note"), "Label captured before leaving site.");
  await userEvent.press(view.getByRole("button", { name: "Save capture" }));

  await waitFor(() => expect(onSaved).toHaveBeenCalled());
  const stored = JSON.parse(
    jest.mocked(AsyncStorage.setItem).mock.calls.at(-1)?.[1] ?? "[]",
  ) as OutboxEntry[];
  expect(stored.at(-1)).toMatchObject({
    jobId: job.id,
    stepId: step.id,
    status: "pending",
    capture: {
      note: "Label captured before leaving site.",
      uploaded: false,
      photo: { uri: "file:///field-capture.jpg", type: "image/jpeg" },
    },
  });
  onlineManager.setOnline(true);
});
