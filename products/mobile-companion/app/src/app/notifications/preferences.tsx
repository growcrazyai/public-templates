import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useState } from "react";
import { StyleSheet, Switch, View } from "react-native";

import { AppText } from "@/components/app-text";
import { Screen } from "@/components/screen";
import { radii, spacing, touchTarget } from "@/theme/tokens";
import { useTheme } from "@/theme/use-theme";

const KEY = "POCKETDESK_NOTIFICATION_PREFERENCES_V1";

export default function NotificationPreferencesScreen() {
  const { tokens } = useTheme();
  const [itemUpdates, setItemUpdates] = useState(true);
  const [dueReminders, setDueReminders] = useState(true);
  useEffect(() => {
    void AsyncStorage.getItem(KEY).then((value) => {
      if (!value) return;
      const saved = JSON.parse(value) as { itemUpdates: boolean; dueReminders: boolean };
      setItemUpdates(saved.itemUpdates);
      setDueReminders(saved.dueReminders);
    });
  }, []);
  const save = (next: { itemUpdates: boolean; dueReminders: boolean }) =>
    void AsyncStorage.setItem(KEY, JSON.stringify(next));
  return (
    <Screen scroll style={styles.root}>
      <AppText accessibilityRole="header" variant="title">
        Notification preferences
      </AppText>
      <AppText style={{ color: tokens.mutedForeground }}>
        Choose which updates enter this in-app inbox.
      </AppText>
      <PreferenceRow
        title="Item updates"
        message="Status, priority, and assignment changes."
        value={itemUpdates}
        onChange={(value) => {
          setItemUpdates(value);
          save({ itemUpdates: value, dueReminders });
        }}
      />
      <PreferenceRow
        title="Due reminders"
        message="Time-sensitive reminders before they expire."
        value={dueReminders}
        onChange={(value) => {
          setDueReminders(value);
          save({ itemUpdates, dueReminders: value });
        }}
      />
      <AppText variant="caption" style={{ color: tokens.mutedForeground }}>
        Delivery channel · in-app inbox
      </AppText>
    </Screen>
  );
}

function PreferenceRow({
  title,
  message,
  value,
  onChange,
}: {
  title: string;
  message: string;
  value: boolean;
  onChange: (value: boolean) => void;
}) {
  const { tokens } = useTheme();
  return (
    <View style={[styles.row, { backgroundColor: tokens.surface, borderColor: tokens.border }]}>
      <View style={styles.copy}>
        <AppText variant="heading">{title}</AppText>
        <AppText style={{ color: tokens.mutedForeground }}>{message}</AppText>
      </View>
      <Switch
        accessibilityLabel={title}
        value={value}
        onValueChange={onChange}
        trackColor={{ false: tokens.surfaceRaised, true: tokens.accent }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: spacing.lg },
  row: {
    minHeight: touchTarget + spacing.xl,
    borderWidth: 1,
    borderRadius: radii.lg,
    padding: spacing.lg,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.lg,
  },
  copy: { flex: 1, gap: spacing.xs },
});
