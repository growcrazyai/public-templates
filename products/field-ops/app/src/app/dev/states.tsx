import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { AppButton } from "@/components/app-button";
import { AppText } from "@/components/app-text";
import { EmptyState } from "@/components/empty-state";
import { ErrorState } from "@/components/error-state";
import { ListRow } from "@/components/list-row";
import { OfflineBanner } from "@/components/offline-banner";
import { Screen } from "@/components/screen";
import { ScreenSkeleton } from "@/components/screen-skeleton";
import { radii, spacing, touchTarget } from "@/theme/tokens";
import { useTheme } from "@/theme/use-theme";

const fixtures = [
  "populated",
  "loading",
  "empty",
  "filtered-empty",
  "refreshing",
  "offline",
  "expired",
  "api-error",
  "idle",
  "submitting",
  "success",
  "validation",
  "queued-offline",
  "sync-failed",
  "reassigned-conflict",
] as const;
type Fixture = (typeof fixtures)[number];

function JobRows({ refreshing = false }: { refreshing?: boolean }) {
  const { tokens } = useTheme();
  return (
    <View style={styles.stack}>
      {refreshing ? (
        <AppText
          accessibilityLiveRegion="polite"
          variant="caption"
          style={{ color: tokens.mutedForeground }}
        >
          Showing saved jobs while checking the route…
        </AppText>
      ) : null}
      <ListRow
        title="Riverside pump room"
        body="Thu 08:00–10:00 · 14 Mill Lane"
        meta="in progress · Mara Singh"
        onPress={() => undefined}
      />
      <ListRow
        title="North quay loading bay"
        body="Thu 10:30–12:00 · Pier 6"
        meta="assigned · saved offline"
        onPress={() => undefined}
      />
    </View>
  );
}

function SyncSpecimen({ status }: { status: "pending" | "synced" | "failed" | "conflict" }) {
  const { tokens } = useTheme();
  const problem = status === "failed" || status === "conflict";
  return (
    <View
      style={[
        styles.sync,
        {
          backgroundColor: tokens.surface,
          borderColor: problem ? tokens.destructive : tokens.border,
        },
      ]}
    >
      <AppText variant="heading">Confirm safe access</AppText>
      <AppText variant="caption">
        {status}
        {status === "conflict" ? " · job reassigned" : ""}
      </AppText>
      {problem ? (
        <AppText accessibilityRole="alert" style={{ color: tokens.destructive }}>
          {status === "conflict"
            ? "Refresh the assignment before retrying."
            : "The update stayed on this device."}
        </AppText>
      ) : null}
      {problem ? <AppButton label="Retry sync" tone="quiet" onPress={() => undefined} /> : null}
    </View>
  );
}

function FixtureView({ fixture }: { fixture: Fixture }) {
  if (fixture === "populated") return <JobRows />;
  if (fixture === "loading") return <ScreenSkeleton rows={3} />;
  if (fixture === "empty")
    return (
      <EmptyState
        title="No assigned jobs"
        message="New site work will appear here after assignment."
      />
    );
  if (fixture === "filtered-empty")
    return (
      <EmptyState
        title="No jobs in this window"
        message="Choose Today or Upcoming to change the schedule window."
        actionLabel="Show today"
        onAction={() => undefined}
      />
    );
  if (fixture === "refreshing") return <JobRows refreshing />;
  if (fixture === "offline")
    return (
      <View style={styles.stack}>
        <OfflineBanner forceOffline />
        <JobRows />
      </View>
    );
  if (fixture === "expired")
    return (
      <ErrorState
        title="Saved jobs expired"
        message="Reconnect before opening this route."
        onRetry={() => undefined}
      />
    );
  if (fixture === "api-error")
    return (
      <ErrorState
        title="Jobs unavailable"
        message="The schedule service returned an error."
        onRetry={() => undefined}
      />
    );
  if (fixture === "idle")
    return (
      <View style={styles.stack}>
        <AppText variant="heading">Confirm safe access</AppText>
        <AppText>Checklist step ready.</AppText>
        <AppButton label="Complete step" onPress={() => undefined} />
      </View>
    );
  if (fixture === "submitting")
    return (
      <View style={styles.stack}>
        <AppText variant="heading">Uploading site capture</AppText>
        <AppButton label="Save capture" loading />
      </View>
    );
  if (fixture === "success") return <SyncSpecimen status="synced" />;
  if (fixture === "validation")
    return (
      <View style={styles.stack}>
        <AppText accessibilityRole="alert">Take a JPEG or PNG photo before saving.</AppText>
        <AppButton label="Take photo" onPress={() => undefined} />
      </View>
    );
  if (fixture === "queued-offline")
    return (
      <View style={styles.stack}>
        <OfflineBanner forceOffline />
        <SyncSpecimen status="pending" />
      </View>
    );
  if (fixture === "sync-failed") return <SyncSpecimen status="failed" />;
  return <SyncSpecimen status="conflict" />;
}

export default function StateGalleryScreen() {
  const [fixture, setFixture] = useState<Fixture>("populated");
  const { tokens } = useTheme();
  if (!__DEV__)
    return (
      <Screen>
        <EmptyState
          title="Development route"
          message="This gallery is available only in development builds."
        />
      </Screen>
    );
  return (
    <Screen padded={false}>
      <View style={styles.picker} accessibilityRole="tablist">
        {fixtures.map((name) => (
          <Pressable
            key={name}
            accessibilityRole="tab"
            accessibilityState={{ selected: fixture === name }}
            onPress={() => setFixture(name)}
            style={({ pressed }) => [
              styles.tab,
              { backgroundColor: fixture === name ? tokens.accent : tokens.surface },
              pressed && { opacity: 0.72 },
            ]}
          >
            <AppText
              variant="caption"
              style={{ color: fixture === name ? tokens.accentForeground : tokens.foreground }}
            >
              {name.replaceAll("-", " ")}
            </AppText>
          </Pressable>
        ))}
      </View>
      <View style={styles.content}>
        <FixtureView fixture={fixture} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  picker: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, padding: spacing.lg },
  tab: {
    minHeight: touchTarget,
    justifyContent: "center",
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
  },
  content: { flex: 1, padding: spacing.lg },
  stack: { gap: spacing.md },
  sync: { borderWidth: 1, borderRadius: radii.lg, padding: spacing.lg, gap: spacing.sm },
});
