import { router, useLocalSearchParams } from "expo-router";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/app-text";
import { ErrorState } from "@/components/error-state";
import { Screen } from "@/components/screen";
import { ScreenSkeleton } from "@/components/screen-skeleton";
import { JobChecklist } from "@/features/jobs/job-checklist";
import { useChecklist, useJob } from "@/features/jobs/use-jobs";
import { radii, spacing } from "@/theme/tokens";
import { useTheme } from "@/theme/use-theme";

export default function JobDetailScreen() {
  const params = useLocalSearchParams<{ id?: string }>();
  const id = params.id ?? "";
  const job = useJob(id);
  const checklist = useChecklist(id);
  const { tokens } = useTheme();
  if (!/^[a-f0-9]{24}$/.test(id))
    return (
      <Screen>
        <ErrorState
          title="Job link unavailable"
          message="This link does not contain a valid job identifier."
          onRetry={() => router.replace("/(tabs)/jobs")}
        />
      </Screen>
    );
  if (job.isPending || checklist.isPending)
    return (
      <Screen>
        <ScreenSkeleton rows={5} />
      </Screen>
    );
  if (job.isError || checklist.isError)
    return (
      <Screen>
        <ErrorState
          title="Job unavailable"
          message="The saved schedule remains on this device. Retry when the connection returns."
          onRetry={() => {
            void job.refetch();
            void checklist.refetch();
          }}
        />
      </Screen>
    );
  const completed = checklist.data.data.filter((step) => step.completedAt).length;
  return (
    <Screen scroll style={styles.root}>
      <View
        style={[styles.summary, { backgroundColor: tokens.surface, borderColor: tokens.border }]}
      >
        <AppText accessibilityRole="header" variant="title">
          {job.data.data.site}
        </AppText>
        <AppText>{job.data.data.address}</AppText>
        <AppText variant="caption" style={{ color: tokens.mutedForeground }}>
          {job.data.data.assigneeName} · {job.data.data.status.replace("-", " ")} · {completed}/
          {checklist.data.data.length} complete
        </AppText>
      </View>
      <JobChecklist
        job={job.data.data}
        steps={checklist.data.data}
        onCapture={(step) =>
          router.push({
            pathname: "/jobs/[id]/capture",
            params: { id: job.data.data.id, stepId: step.id },
          })
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  root: { gap: spacing.lg },
  summary: { borderWidth: 1, borderRadius: radii.lg, padding: spacing.lg, gap: spacing.sm },
});
