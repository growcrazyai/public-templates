import { router } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";

import { AppButton } from "@/components/app-button";
import { AppText } from "@/components/app-text";
import { Screen } from "@/components/screen";
import { radii, spacing, touchTarget } from "@/theme/tokens";
import { type ThemePreference, useTheme } from "@/theme/use-theme";

const choices: { label: string; value: ThemePreference }[] = [
  { label: "System", value: "system" },
  { label: "Light", value: "light" },
  { label: "Dark", value: "dark" },
];

export default function SettingsScreen() {
  const { preference, setPreference, tokens } = useTheme();
  return (
    <Screen scroll style={styles.root}>
      <AppText accessibilityRole="header" variant="title">
        Settings
      </AppText>
      <View style={styles.section}>
        <AppText variant="heading">Appearance</AppText>
        <AppText style={{ color: tokens.mutedForeground }}>
          Follow the device or keep a preferred reading mode.
        </AppText>
        <View
          accessibilityRole="radiogroup"
          style={[styles.choices, { backgroundColor: tokens.surfaceRaised }]}
        >
          {choices.map((choice) => {
            const selected = preference === choice.value;
            return (
              <Pressable
                key={choice.value}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
                accessibilityLabel={`${choice.label} theme`}
                onPress={() => setPreference(choice.value)}
                style={({ pressed }) => [
                  styles.choice,
                  selected && { backgroundColor: tokens.surface },
                  pressed && { opacity: 0.72 },
                ]}
              >
                <AppText
                  variant="label"
                  style={{ color: selected ? tokens.accentStrong : tokens.mutedForeground }}
                >
                  {choice.label}
                </AppText>
              </Pressable>
            );
          })}
        </View>
      </View>
      <View style={styles.section}>
        <AppText variant="heading">Notifications</AppText>
        <AppText style={{ color: tokens.mutedForeground }}>
          Choose which item updates enter the in-app inbox.
        </AppText>
        <AppButton
          label="Notification preferences"
          tone="quiet"
          onPress={() => router.push("/notifications/preferences")}
        />
      </View>
      {__DEV__ ? (
        <View style={styles.section}>
          <AppText variant="heading">Development proof</AppText>
          <AppText style={{ color: tokens.mutedForeground }}>
            Inspect every network and mutation state without changing the live service.
          </AppText>
          <AppButton
            label="Open state gallery"
            tone="quiet"
            onPress={() => router.push("/dev/states")}
          />
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  root: { gap: spacing.xl },
  section: { gap: spacing.md },
  choices: { flexDirection: "row", padding: spacing.xs, borderRadius: radii.md },
  choice: {
    minHeight: touchTarget,
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.sm,
  },
});
