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
        title="That page is not in this notebook"
        message="The link may be incomplete or point to a note that moved."
        actionLabel="Back to notes"
        onAction={() => router.replace("/(tabs)/notes")}
      />
    </Screen>
  );
}
