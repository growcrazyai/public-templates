import * as Haptics from "expo-haptics";
import { Controller, useForm } from "react-hook-form";
import { useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppButton } from "@/components/app-button";
import { AppText } from "@/components/app-text";
import { TextField } from "@/components/text-field";
import { ApiError, type Note, type NoteInput } from "@/lib/api/client";
import { radii, spacing, touchTarget } from "@/theme/tokens";
import { useTheme } from "@/theme/use-theme";

type Props = {
  initialValue?: Note;
  onSave: (input: NoteInput) => Promise<void>;
  onDelete?: () => Promise<void>;
};

const fieldMessages: Record<string, string> = {
  too_big: "Keep the title under 120 characters.",
  too_small: "Enter a title.",
  invalid_type: "Enter a valid value.",
};

export function NoteEditor({ initialValue, onSave, onDelete }: Props) {
  const insets = useSafeAreaInsets();
  const { tokens } = useTheme();
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const {
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<NoteInput>({
    defaultValues: {
      title: initialValue?.title ?? "",
      body: initialValue?.body ?? "",
      pinned: initialValue?.pinned ?? false,
      status: initialValue?.status ?? "todo",
      priority: initialValue?.priority ?? "medium",
    },
  });

  const submit = handleSubmit(async (values) => {
    try {
      await onSave({ ...values, title: values.title.trim() });
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (error) {
      if (error instanceof ApiError && error.fields) {
        for (const [field, codes] of Object.entries(error.fields)) {
          if (field === "title" || field === "body") {
            const code = codes[0] ?? "";
            setError(field, { message: fieldMessages[code] ?? codes[0] ?? error.message });
          }
        }
      } else {
        setError("root", {
          message: error instanceof Error ? error.message : "The item could not be saved.",
        });
      }
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }
  });

  const confirmDelete = () => {
    if (!onDelete) return;
    Alert.alert("Delete this item?", "This cannot be undone.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          setDeleteError(null);
          setIsDeleting(true);
          try {
            await onDelete();
            await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          } catch (error) {
            setDeleteError(
              error instanceof Error ? error.message : "The item could not be deleted. Try again.",
            );
            await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
          } finally {
            setIsDeleting(false);
          }
        },
      },
    ]);
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={insets.top + 44}
      style={styles.fill}
    >
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing.xl }]}
        keyboardShouldPersistTaps="handled"
      >
        <Controller
          control={control}
          name="title"
          rules={{
            validate: (value) => value.trim().length > 0 || "Enter a title",
            maxLength: { value: 120, message: "Keep the title under 120 characters." },
          }}
          render={({ field: { onBlur, onChange, value } }) => (
            <TextField
              label="Title"
              value={value}
              onBlur={onBlur}
              onChangeText={onChange}
              error={errors.title?.message}
              autoCapitalize="sentences"
              returnKeyType="next"
            />
          )}
        />
        <Controller
          control={control}
          name="status"
          render={({ field: { onChange, value } }) => (
            <ChoiceGroup
              label="Status"
              value={value ?? "todo"}
              choices={["todo", "in-progress", "done"]}
              onChange={onChange}
            />
          )}
        />
        <Controller
          control={control}
          name="priority"
          render={({ field: { onChange, value } }) => (
            <ChoiceGroup
              label="Priority"
              value={value ?? "medium"}
              choices={["low", "medium", "high"]}
              onChange={onChange}
            />
          )}
        />
        <Controller
          control={control}
          name="body"
          rules={{
            maxLength: { value: 10_000, message: "Keep the item under 10,000 characters." },
          }}
          render={({ field: { onBlur, onChange, value } }) => (
            <TextField
              label="Body"
              value={value}
              onBlur={onBlur}
              onChangeText={onChange}
              error={errors.body?.message}
              hint="Optional · 10,000 characters maximum"
              multiline
            />
          )}
        />
        <Controller
          control={control}
          name="pinned"
          render={({ field: { onChange, value } }) => (
            <View
              style={[
                styles.pinRow,
                { borderColor: tokens.border, backgroundColor: tokens.surface },
              ]}
            >
              <View style={styles.pinCopy}>
                <AppText variant="label">Pin item</AppText>
                <AppText variant="caption" style={{ color: tokens.mutedForeground }}>
                  Keep it near the top of the list.
                </AppText>
              </View>
              <Switch
                accessibilityLabel="Pin item"
                value={value}
                onValueChange={onChange}
                trackColor={{ false: tokens.surfaceRaised, true: tokens.accent }}
              />
            </View>
          )}
        />
        {errors.root?.message ? (
          <AppText accessibilityRole="alert" style={{ color: tokens.destructive }}>
            {errors.root.message}
          </AppText>
        ) : null}
        <AppButton label="Save item" loading={isSubmitting} onPress={() => void submit()} />
        {deleteError ? (
          <AppText
            accessibilityRole="alert"
            accessibilityLiveRegion="assertive"
            style={{ color: tokens.destructive }}
          >
            {deleteError}
          </AppText>
        ) : null}
        {onDelete ? (
          <AppButton
            label={deleteError ? "Try delete again" : "Delete item"}
            loading={isDeleting}
            tone="danger"
            onPress={confirmDelete}
          />
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function ChoiceGroup<T extends string>({ label, value, choices, onChange }: { label: string; value: T; choices: T[]; onChange: (value: T) => void }) {
  const { tokens } = useTheme();
  return <View style={styles.choiceSection}><AppText variant="label">{label}</AppText><View accessibilityRole="radiogroup" style={[styles.choices, { backgroundColor: tokens.surfaceRaised }]}>{choices.map((choice) => { const selected = choice === value; return <Pressable key={choice} accessibilityRole="radio" accessibilityLabel={`${label} ${choice.replace("-", " ")}`} accessibilityState={{ checked: selected }} onPress={() => onChange(choice)} style={({ pressed }) => [styles.choice, selected && { backgroundColor: tokens.surface }, pressed && { opacity: 0.72 }]}><AppText variant="caption" style={{ color: selected ? tokens.accentStrong : tokens.mutedForeground }}>{choice.replace("-", " ")}</AppText></Pressable>; })}</View></View>;
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { gap: spacing.xl, paddingHorizontal: spacing.lg, paddingTop: spacing.xl },
  pinRow: {
    minHeight: touchTarget + spacing.lg,
    borderWidth: 1,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  pinCopy: { flex: 1, gap: spacing.xs },
  choiceSection: { gap: spacing.sm },
  choices: { flexDirection: "row", padding: spacing.xs, borderRadius: radii.md },
  choice: { minHeight: touchTarget, flex: 1, alignItems: "center", justifyContent: "center", borderRadius: radii.sm },
});
