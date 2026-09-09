import AsyncStorage from "@react-native-async-storage/async-storage";
import NetInfo from "@react-native-community/netinfo";
import { onlineManager, useQuery } from "@tanstack/react-query";
import {
  createContext,
  createElement,
  type PropsWithChildren,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

import { queryClient } from "@/features/notes/use-notes";
import {
  ApiError,
  completeChecklistStep,
  getChecklist,
  getJob,
  listJobs,
  uploadCapture,
  type ChecklistStep,
  type CaptureInput,
  type CompleteStepInput,
  type Job,
} from "@/lib/api/client";

const OUTBOX_KEY = "FIELDMARK_OUTBOX_V1";
export type OutboxEntry = CompleteStepInput & {
  id: string;
  jobId: string;
  stepId: string;
  stepTitle: string;
  capture: (Pick<CaptureInput, "note" | "photo"> & { uploaded: boolean }) | null;
  status: "pending" | "synced" | "failed" | "conflict";
  message: string | null;
};

type OutboxContextValue = {
  entries: OutboxEntry[];
  queue: (
    job: Job,
    step: ChecklistStep,
    completed: boolean,
    value: string | null,
    capture?: Pick<CaptureInput, "note" | "photo">,
  ) => Promise<void>;
  retry: (id: string) => Promise<void>;
  replayPending: () => Promise<void>;
};
const OutboxContext = createContext<OutboxContextValue | null>(null);

export function JobsDataProvider({ children }: PropsWithChildren) {
  const [entries, setEntries] = useState<OutboxEntry[]>([]);
  const entriesRef = useRef(entries);
  entriesRef.current = entries;

  const replace = async (change: (current: OutboxEntry[]) => OutboxEntry[]) => {
    const next = change(entriesRef.current).slice(-20);
    entriesRef.current = next;
    setEntries(next);
    await AsyncStorage.setItem(OUTBOX_KEY, JSON.stringify(next));
  };

  const replay = async (entry: OutboxEntry) => {
    let currentEntry = entry;
    try {
      if (currentEntry.capture && !currentEntry.capture.uploaded) {
        await uploadCapture({
          jobId: currentEntry.jobId,
          stepId: currentEntry.stepId,
          userId: currentEntry.assigneeId,
          note: currentEntry.capture.note,
          photo: currentEntry.capture.photo,
        });
        currentEntry = {
          ...currentEntry,
          capture: { ...currentEntry.capture, uploaded: true },
        };
        await replace((entries) =>
          entries.map((item) => (item.id === currentEntry.id ? currentEntry : item)),
        );
      }
      await completeChecklistStep(currentEntry.stepId, outboxPayload(currentEntry));
      await replace((current) =>
        current.map((item) =>
          item.id === currentEntry.id ? { ...item, status: "synced", message: null } : item,
        ),
      );
      await queryClient.invalidateQueries({ queryKey: ["jobs", currentEntry.jobId, "checklist"] });
    } catch (error) {
      const conflict = error instanceof ApiError && error.code === "JOB_REASSIGNED";
      await replace((current) =>
        current.map((item) =>
          item.id === currentEntry.id
            ? {
                ...item,
                status: conflict ? "conflict" : "failed",
                message: error instanceof Error ? error.message : "Sync failed.",
              }
            : item,
        ),
      );
    }
  };

  const replayPending = async () => {
    for (const entry of entriesRef.current.filter((item) => item.status === "pending"))
      await replay(entry);
  };
  const replayPendingRef = useRef(replayPending);
  replayPendingRef.current = replayPending;

  useEffect(() => {
    void AsyncStorage.getItem(OUTBOX_KEY).then((value) => {
      if (!value) return;
      const restored = JSON.parse(value) as OutboxEntry[];
      setEntries(restored);
      entriesRef.current = restored;
      if (onlineManager.isOnline() !== false) void replayPendingRef.current();
    });
    const unsubscribe = NetInfo.addEventListener((state) => {
      const online = state.isConnected !== false && state.isInternetReachable !== false;
      onlineManager.setOnline(online);
      if (online) void replayPendingRef.current();
    });
    return unsubscribe;
  }, []);

  const queue = async (
    job: Job,
    step: ChecklistStep,
    completed: boolean,
    value: string | null,
    capture?: Pick<CaptureInput, "note" | "photo">,
  ) => {
    const queuedAt = new Date().toISOString();
    const entry: OutboxEntry = {
      id: `${step.id}:${queuedAt}`,
      jobId: job.id,
      stepId: step.id,
      stepTitle: step.title,
      capture: capture ? { ...capture, uploaded: false } : null,
      completed,
      value,
      assigneeId: job.assigneeId,
      queuedAt,
      status: "pending",
      message: null,
    };
    await replace((current) => [...current, entry]);
    queryClient.setQueryData(
      ["jobs", job.id, "checklist"],
      (current: { data: ChecklistStep[] } | undefined) =>
        current
          ? {
              data: current.data.map((item) =>
                item.id === step.id
                  ? {
                      ...item,
                      completedAt: completed ? queuedAt : null,
                      completedBy: completed ? job.assigneeId : null,
                      value,
                      syncState: "pending",
                    }
                  : item,
              ),
            }
          : current,
    );
    if (onlineManager.isOnline() !== false) await replay(entry);
  };

  const retry = async (id: string) => {
    const entry = entriesRef.current.find((item) => item.id === id);
    if (!entry) return;
    let assigneeId = entry.assigneeId;
    if (entry.status === "conflict") {
      try {
        assigneeId = (await getJob(entry.jobId)).data.assigneeId;
      } catch (error) {
        await replace((current) =>
          current.map((item) =>
            item.id === id
              ? {
                  ...item,
                  status: "failed",
                  message:
                    error instanceof Error
                      ? error.message
                      : "The assignment could not be refreshed.",
                }
              : item,
          ),
        );
        return;
      }
    }
    const pending = { ...entry, assigneeId, status: "pending" as const, message: null };
    await replace((current) => current.map((item) => (item.id === id ? pending : item)));
    await replay(pending);
  };

  return createElement(
    OutboxContext.Provider,
    { value: { entries, queue, retry, replayPending } },
    children,
  );
}

export function useOutbox() {
  const value = useContext(OutboxContext);
  if (!value) throw new Error("useOutbox must be used inside JobsDataProvider");
  return value;
}

export function useJobs(scope: "today" | "upcoming" | "all" = "all") {
  return useQuery({ queryKey: ["jobs", scope], queryFn: ({ signal }) => listJobs(scope, signal) });
}
export function useJob(id: string) {
  return useQuery({
    queryKey: ["jobs", id],
    queryFn: ({ signal }) => getJob(id, signal),
    enabled: /^[a-f0-9]{24}$/.test(id),
  });
}
export function useChecklist(jobId: string) {
  return useQuery({
    queryKey: ["jobs", jobId, "checklist"],
    queryFn: ({ signal }) => getChecklist(jobId, signal),
    enabled: /^[a-f0-9]{24}$/.test(jobId),
  });
}

export function stepSyncState(step: ChecklistStep, entries: OutboxEntry[]) {
  return entries.toReversed().find((entry) => entry.stepId === step.id)?.status ?? step.syncState;
}

export function outboxPayload(entry: OutboxEntry): CompleteStepInput {
  return {
    completed: entry.completed,
    value: entry.value,
    assigneeId: entry.assigneeId,
    queuedAt: entry.queuedAt,
  };
}
