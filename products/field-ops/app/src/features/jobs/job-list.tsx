import { router } from "expo-router";
import { useNetInfo } from "@react-native-community/netinfo";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/app-text";
import { EmptyState } from "@/components/empty-state";
import { ErrorState } from "@/components/error-state";
import { ListRow } from "@/components/list-row";
import { ScreenSkeleton } from "@/components/screen-skeleton";
import { spacing } from "@/theme/tokens";
import { useTheme } from "@/theme/use-theme";
import { useJobs } from "./use-jobs";

export function JobList() {
  const today = useJobs("today");
  const upcoming = useJobs("upcoming");
  const network = useNetInfo();
  const { tokens } = useTheme();
  const offline = network.isConnected === false || network.isInternetReachable === false;
  if (today.isPending || upcoming.isPending) return <ScreenSkeleton rows={5} />;
  if (today.isError || upcoming.isError)
    return (
      <ErrorState
        title="Jobs unavailable"
        message="Saved jobs stay on this device. Pull down or retry when the signal returns."
        onRetry={() => {
          void today.refetch();
          void upcoming.refetch();
        }}
      />
    );
  const sections = [
    { title: "Today", jobs: today.data.data },
    { title: "Upcoming", jobs: upcoming.data.data },
  ];
  if (sections.every((section) => section.jobs.length === 0))
    return (
      <EmptyState
        title="No assigned jobs"
        message="New site work will appear here after assignment."
      />
    );
  return (
    <View style={styles.root}>
      {offline ? (
        <AppText accessibilityRole="alert" variant="caption" style={{ color: tokens.accentStrong }}>
          Offline · every job below is saved on this device.
        </AppText>
      ) : null}
      {sections.map((section) => (
        <View key={section.title} style={styles.section}>
          <AppText variant="heading">{section.title}</AppText>
          {section.jobs.map((job) => (
            <ListRow
              key={job.id}
              title={job.site}
              body={`${formatWindow(job.windowStart, job.windowEnd)} · ${job.address}`}
              meta={`${job.status.replace("-", " ")} · ${offline ? "saved offline" : job.assigneeName}`}
              onPress={() => router.push({ pathname: "/jobs/[id]", params: { id: job.id } })}
            />
          ))}
        </View>
      ))}
    </View>
  );
}

function formatWindow(start: string, end: string) {
  const options: Intl.DateTimeFormatOptions = {
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
  };
  return `${new Date(start).toLocaleString(undefined, options)}–${new Date(end).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}`;
}

const styles = StyleSheet.create({
  root: { gap: spacing.xl, paddingBottom: spacing.xxl },
  section: { gap: spacing.md },
});
