import { Pressable, StyleSheet, View } from "react-native";

import { AppButton } from "@/components/app-button";
import { AppText } from "@/components/app-text";
import type { ChecklistStep, Job } from "@/lib/api/client";
import { radii, spacing, touchTarget } from "@/theme/tokens";
import { useTheme } from "@/theme/use-theme";
import { stepSyncState, useOutbox } from "./use-jobs";

export function JobChecklist({
  job,
  steps,
  onCapture,
}: {
  job: Job;
  steps: ChecklistStep[];
  onCapture: (step: ChecklistStep) => void;
}) {
  const { entries, queue } = useOutbox();
  const { tokens } = useTheme();
  return (
    <View style={styles.root}>
      {steps.map((step) => {
        const state = stepSyncState(step, entries);
        const complete =
          step.completedAt !== null ||
          (["pending", "synced"].includes(state) &&
            entries.some((entry) => entry.stepId === step.id && entry.completed));
        const danger = state === "failed" || state === "conflict";
        return (
          <View
            key={step.id}
            style={[
              styles.card,
              {
                backgroundColor: tokens.surface,
                borderColor: danger ? tokens.destructive : tokens.border,
              },
            ]}
          >
            <Pressable
              accessibilityRole="checkbox"
              accessibilityState={{ checked: complete }}
              accessibilityLabel={`${step.position}. ${step.title}`}
              accessibilityHint={
                step.kind === "check"
                  ? "Marks this step complete or reopens it"
                  : "Opens the value and photo capture"
              }
              onPress={() =>
                step.kind === "check"
                  ? void queue(job, step, !complete, step.value)
                  : onCapture(step)
              }
              style={({ pressed }) => [styles.step, pressed && { opacity: 0.7 }]}
            >
              <View
                style={[
                  styles.check,
                  { backgroundColor: complete ? tokens.accent : tokens.surfaceRaised },
                ]}
              >
                <AppText>{complete ? "✓" : String(step.position)}</AppText>
              </View>
              <View style={styles.copy}>
                <AppText variant="heading">{step.title}</AppText>
                <AppText
                  variant="caption"
                  style={{ color: danger ? tokens.destructive : tokens.mutedForeground }}
                >
                  {step.kind.replace("-", " ")} · {state}
                  {state === "conflict" ? " · job reassigned" : ""}
                </AppText>
                {step.value ? <AppText>{step.value}</AppText> : null}
              </View>
            </Pressable>
            <AppButton
              label={step.kind === "photo-slot" ? "Add required photo" : "Add field capture"}
              tone="quiet"
              onPress={() => onCapture(step)}
            />
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: spacing.md, paddingBottom: spacing.xxl },
  card: { borderWidth: 1, borderRadius: radii.lg, padding: spacing.md, gap: spacing.sm },
  step: { minHeight: touchTarget, flexDirection: "row", alignItems: "center", gap: spacing.md },
  check: {
    width: touchTarget,
    height: touchTarget,
    borderRadius: radii.pill,
    alignItems: "center",
    justifyContent: "center",
  },
  copy: { flex: 1, gap: spacing.xs },
});
