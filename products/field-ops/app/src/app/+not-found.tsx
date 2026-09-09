import { router } from "expo-router";

import { AppText } from "@/components/app-text";
import { EmptyState } from "@/components/empty-state";
import { Screen } from "@/components/screen";

export default function NotFoundScreen() {
  return (
    <Screen>
      <AppText accessibilityRole="header" variant="caption">
        UNKNOWN LINK
      </AppText>
      <EmptyState
        title="That field route is unavailable"
        message="The link may be incomplete or point to a job that changed."
        actionLabel="Back to jobs"
        onAction={() => router.replace("/(tabs)/jobs")}
      />
    </Screen>
  );
}
