import { router, useLocalSearchParams } from "expo-router";

import { ErrorState } from "@/components/error-state";
import { Screen } from "@/components/screen";
import { ScreenSkeleton } from "@/components/screen-skeleton";
import { StepCapture } from "@/features/jobs/step-capture";
import { useChecklist, useJob } from "@/features/jobs/use-jobs";

export default function CaptureScreen() {
  const { id = "", stepId = "" } = useLocalSearchParams<{ id?: string; stepId?: string }>();
  const job = useJob(id);
  const checklist = useChecklist(id);
  if (job.isPending || checklist.isPending)
    return (
      <Screen>
        <ScreenSkeleton rows={3} />
      </Screen>
    );
  const step = checklist.data?.data.find((candidate) => candidate.id === stepId);
  if (job.isError || checklist.isError || !job.data || !step)
    return (
      <Screen>
        <ErrorState
          title="Capture step unavailable"
          message="Return to the job and choose a current checklist step."
          onRetry={() => router.replace({ pathname: "/jobs/[id]", params: { id } })}
        />
      </Screen>
    );
  return (
    <Screen scroll padded={false}>
      <StepCapture
        job={job.data.data}
        step={step}
        onSaved={() => router.replace({ pathname: "/jobs/[id]", params: { id } })}
      />
    </Screen>
  );
}
