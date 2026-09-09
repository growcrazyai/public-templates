import { FlashList, type FlashListRef } from "@shopify/flash-list";
import { router, useNavigation } from "expo-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, RefreshControl, StyleSheet, View } from "react-native";

import { AppButton } from "@/components/app-button";
import { AppText } from "@/components/app-text";
import { EmptyState } from "@/components/empty-state";
import { ErrorState } from "@/components/error-state";
import { ListRow } from "@/components/list-row";
import { ScreenSkeleton } from "@/components/screen-skeleton";
import { TextField } from "@/components/text-field";
import type { Note } from "@/lib/api/client";
import { spacing } from "@/theme/tokens";
import { useTheme } from "@/theme/use-theme";

import { useCacheDisposition, useNotes } from "./use-notes";

function formatUpdated(value: string) {
  return `Updated ${new Date(value).toLocaleDateString(undefined, { month: "short", day: "numeric" })}`;
}

export function NoteList() {
  const [draftSearch, setDraftSearch] = useState("");
  const [search, setSearch] = useState("");
  const listRef = useRef<FlashListRef<Note>>(null);
  const navigation = useNavigation();
  const cacheDisposition = useCacheDisposition();
  const { tokens } = useTheme();
  const query = useNotes(search);

  useEffect(() => {
    const timeout = setTimeout(() => setSearch(draftSearch.trim()), 250);
    return () => clearTimeout(timeout);
  }, [draftSearch]);

  useEffect(
    () =>
      (
        navigation as typeof navigation & {
          addListener: (event: "tabPress", listener: () => void) => () => void;
        }
      ).addListener("tabPress", () => {
        listRef.current?.scrollToOffset({ offset: 0, animated: true });
      }),
    [navigation],
  );

  const notes = useMemo(() => query.data?.pages.flatMap((page) => page.data) ?? [], [query.data]);
  const hasCachedData = notes.length > 0;

  if (cacheDisposition === "expired" && query.fetchStatus === "paused" && !hasCachedData) {
    return (
      <ErrorState
        title="Saved items expired"
        message="Reconnect to refresh this device before items can be shown."
        onRetry={() => void query.refetch()}
      />
    );
  }
  if (query.isPending) return <ScreenSkeleton />;
  if (query.isError && !hasCachedData) {
    if (cacheDisposition === "expired") {
      return (
        <ErrorState
          title="Saved items expired"
          message="Reconnect to refresh this device before items can be shown."
          onRetry={() => void query.refetch()}
        />
      );
    }
    return (
      <ErrorState
        title="Items are out of reach"
        message="Check the connection and try again."
        onRetry={() => void query.refetch()}
      />
    );
  }

  return (
    <View style={styles.root}>
      <View style={styles.toolbar}>
        <TextField
          label="Find items"
          value={draftSearch}
          onChangeText={setDraftSearch}
          placeholder="Title or body"
          returnKeyType="search"
        />
        <AppButton label="New item" onPress={() => router.push("/notes/new")} />
      </View>
      {query.isFetching && hasCachedData ? (
        <AppText
          accessibilityLiveRegion="polite"
          variant="caption"
          style={{ color: tokens.mutedForeground }}
        >
          Showing saved items while checking for updates…
        </AppText>
      ) : null}
      <FlashList
        ref={listRef}
        data={notes}
        contentContainerStyle={styles.list}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        keyExtractor={(note) => note.id}
        renderItem={({ item }) => (
          <ListRow
            title={item.title}
            body={item.body}
            meta={`${item.priority} priority · ${item.status.replace("-", " ")} · ${formatUpdated(item.updatedAt)}`}
            pinned={item.pinned}
            onPress={() => router.push({ pathname: "/notes/[id]", params: { id: item.id } })}
          />
        )}
        refreshControl={
          <RefreshControl
            refreshing={query.isRefetching && !query.isFetchingNextPage}
            onRefresh={() => void query.refetch()}
            tintColor={tokens.accent}
            colors={[tokens.accent]}
          />
        }
        onEndReached={() => {
          if (query.hasNextPage && !query.isFetchingNextPage) void query.fetchNextPage();
        }}
        onEndReachedThreshold={0.35}
        ListEmptyComponent={
          <EmptyState
            title={search ? "No matching items" : "Your item list is open"}
            message={
              search
                ? "Try another phrase or clear the filter."
                : "Add the next record that needs attention."
            }
            actionLabel={search ? "Clear filter" : "Create first item"}
            onAction={search ? () => setDraftSearch("") : () => router.push("/notes/new")}
          />
        }
        ListFooterComponent={
          query.isFetchingNextPage ? (
            <View
              style={styles.footer}
              accessibilityRole="progressbar"
              accessibilityLabel="Loading more items"
            >
              <ActivityIndicator color={tokens.accent} />
            </View>
          ) : notes.length > 0 ? (
            <AppText
              variant="caption"
              style={[styles.footerText, { color: tokens.mutedForeground }]}
            >
              {query.hasNextPage ? "Scroll for more" : `${notes.length} items · all caught up`}
            </AppText>
          ) : null
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, gap: spacing.md },
  toolbar: { gap: spacing.md },
  list: { paddingTop: spacing.sm, paddingBottom: 96 },
  separator: { height: spacing.md },
  footer: {
    minHeight: spacing.xxl * 2 + spacing.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  footerText: { paddingVertical: spacing.xl, textAlign: "center" },
});
