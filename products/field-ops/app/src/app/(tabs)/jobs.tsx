import { JobList } from "@/features/jobs/job-list";
import { Screen } from "@/components/screen";
import { AppText } from "@/components/app-text";
import { spacing } from "@/theme/tokens";

export default function JobsScreen() {
  return (
    <Screen scroll style={{ gap: spacing.lg }}>
      <AppText accessibilityRole="header" variant="title">
        Jobs
      </AppText>
      <JobList />
    </Screen>
  );
}
