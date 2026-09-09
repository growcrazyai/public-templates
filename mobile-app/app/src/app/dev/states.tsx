import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { AppButton } from "@/components/app-button";
import { AppText } from "@/components/app-text";
import { EmptyState } from "@/components/empty-state";
import { ErrorState } from "@/components/error-state";
import { OfflineBanner } from "@/components/offline-banner";
import { Screen } from "@/components/screen";
import { ScreenSkeleton } from "@/components/screen-skeleton";
import { ListRow } from "@/components/list-row";
import { NoteEditor } from "@/features/notes/note-editor";
import { ApiError, type Note } from "@/lib/api/client";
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
  "mutation-failure",
  "conflict",
] as const;
type Fixture = (typeof fixtures)[number];

const cachedNotes: Note[] = [
  {
    id: "65a000000000000000000001",
    title: "Release checklist",
    body: "Confirm the migration, publish the release notes, and watch readiness after deploy.",
    pinned: true,
    createdAt: "2026-08-31T09:00:00.000Z",
    updatedAt: "2026-09-03T08:45:00.000Z",
  },
  {
    id: "65a000000000000000000002",
    title: "Interview questions",
    body: "Ask where the current handoff loses context.",
    pinned: true,
    createdAt: "2026-08-30T10:30:00.000Z",
    updatedAt: "2026-09-03T08:15:00.000Z",
  },
];

function CachedRows({ refreshing = false }: { refreshing?: boolean }) {
  const { tokens } = useTheme();
  return (
    <View style={styles.fixture}>
      {refreshing ? (
        <AppText
          accessibilityLiveRegion="polite"
          variant="caption"
          style={{ color: tokens.mutedForeground }}
        >
          Showing saved notes while checking for updates…
        </AppText>
      ) : null}
      {cachedNotes.map((note) => (
        <ListRow
          key={note.id}
          title={note.title}
          body={note.body}
          meta="Saved on this device"
          pinned={note.pinned}
          onPress={() => undefined}
        />
      ))}
    </View>
  );
}

function FixtureScreen({ fixture }: { fixture: Fixture }) {
  const { tokens } = useTheme();
  if (fixture === "populated") return <CachedRows />;
  if (fixture === "loading") return <ScreenSkeleton rows={3} />;
  if (fixture === "empty") {
    return (
      <EmptyState
        title="Your notebook is open"
        message="Create a note to begin."
        actionLabel="Create first note"
        onAction={() => undefined}
      />
    );
  }
  if (fixture === "filtered-empty") {
    return (
      <EmptyState
        title="No matching notes"
        message="Try another phrase or clear the filter."
        actionLabel="Clear filter"
        onAction={() => undefined}
      />
    );
  }
  if (fixture === "refreshing") return <CachedRows refreshing />;
  if (fixture === "offline") {
    return (
      <View style={styles.fixture}>
        <OfflineBanner forceOffline />
        <CachedRows />
      </View>
    );
  }
  if (fixture === "expired") {
    return (
      <ErrorState
        title="Saved notes expired"
        message="Reconnect to refresh this device."
        onRetry={() => undefined}
      />
    );
  }
  if (fixture === "api-error") {
    return (
      <ErrorState
        title="Notes are out of reach"
        message="The service returned an error."
        onRetry={() => undefined}
      />
    );
  }
  if (fixture === "idle") return <NoteEditor onSave={async () => undefined} />;
  if (fixture === "submitting") {
    return (
      <View style={styles.fixture}>
        <AppText variant="heading">Saving a note</AppText>
        <AppButton label="Save note" loading />
      </View>
    );
  }
  if (fixture === "success") {
    return (
      <View style={styles.fixture} accessibilityLiveRegion="polite">
        <AppText variant="heading">Note saved</AppText>
        <AppText>The latest version is now available on this device.</AppText>
      </View>
    );
  }
  const editorError =
    fixture === "validation"
      ? new ApiError(400, "VALIDATION_ERROR", "Check the highlighted fields.", {
          title: ["too_big"],
        })
      : fixture === "conflict"
        ? new ApiError(
            409,
            "NOTE_CONFLICT",
            "This note changed after you opened it. Review the latest version and try again.",
          )
        : new ApiError(500, "INTERNAL_ERROR", "The note could not be saved. Try again.");
  return (
    <View style={styles.fixture}>
      <AppText
        accessibilityRole="alert"
        accessibilityLiveRegion="assertive"
        style={{ color: tokens.destructive }}
      >
        Previewed response: {editorError.message}
      </AppText>
      <NoteEditor
        onSave={async () => {
          throw editorError;
        }}
      />
    </View>
  );
}

export default function StateGalleryScreen() {
  const [fixture, setFixture] = useState<Fixture>("populated");
  const { tokens } = useTheme();
  if (!__DEV__) {
    return (
      <Screen>
        <EmptyState
          title="Development route"
          message="This gallery is available only in development builds."
        />
      </Screen>
    );
  }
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
              {name.replace("-", " ")}
            </AppText>
          </Pressable>
        ))}
      </View>
      <View style={styles.fixture}>
        <FixtureScreen fixture={fixture} />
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
  fixture: { flex: 1, gap: spacing.md, padding: spacing.lg },
});
