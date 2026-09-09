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
        title="That page is not in Pocketdesk"
        message="The link may be incomplete or point to an item that moved."
        actionLabel="Back to items"
        onAction={() => router.replace("/(tabs)/notes")}
      />
    </Screen>
  );
}
