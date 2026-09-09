import * as ImagePicker from "expo-image-picker";
import * as Haptics from "expo-haptics";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { AppButton } from "@/components/app-button";
import { AppText } from "@/components/app-text";
import { TextField } from "@/components/text-field";
import type { ChecklistStep, Job } from "@/lib/api/client";
import { spacing } from "@/theme/tokens";
import { useTheme } from "@/theme/use-theme";
import { useOutbox } from "./use-jobs";

type Photo = { uri: string; name: string; type: "image/jpeg" | "image/png" };
export function StepCapture({
  job,
  step,
  onSaved,
}: {
  job: Job;
  step: ChecklistStep;
  onSaved: () => void;
}) {
  const [note, setNote] = useState("");
  const [value, setValue] = useState(step.value ?? "");
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { tokens } = useTheme();
  const { queue } = useOutbox();

  const takePhoto = async () => {
    setError(null);
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      setError("Camera permission is needed for a field capture.");
      return;
    }
    const result = await ImagePicker.launchCameraAsync({ mediaTypes: ["images"], quality: 0.8 });
    if (result.canceled) return;
    const asset = result.assets[0]!;
    const type = asset.mimeType === "image/png" ? "image/png" : "image/jpeg";
    setPhoto({
      uri: asset.uri,
      name: asset.fileName ?? `field-capture.${type === "image/png" ? "png" : "jpg"}`,
      type,
    });
  };

  const save = async () => {
    const normalizedValue = value.trim();
    if (step.kind === "value" && !normalizedValue) {
      setError("Record the measured value and unit before saving.");
      return;
    }
    if (step.kind !== "value" && !photo) {
      setError("Take a JPEG or PNG photo before saving.");
      return;
    }
    setPending(true);
    setError(null);
    try {
      await queue(
        job,
        step,
        true,
        step.kind === "value" ? normalizedValue : step.value,
        photo ? { note, photo } : undefined,
      );
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      onSaved();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The update could not be saved locally.");
    } finally {
      setPending(false);
    }
  };

  return (
    <View style={styles.root}>
      <AppText variant="caption" style={{ color: tokens.accentStrong }}>
        STEP {step.position} · {step.kind.replace("-", " ").toUpperCase()}
      </AppText>
      <AppText accessibilityRole="header" variant="title">
        {step.title}
      </AppText>
      <AppText style={{ color: tokens.mutedForeground }}>{job.site}</AppText>
      <TextField
        label="Field note"
        value={note}
        onChangeText={setNote}
        multiline
        hint="Optional · stays in place if upload fails"
      />
      {step.kind === "value" ? (
        <TextField
          label="Step value"
          value={value}
          onChangeText={setValue}
          hint="Record the measured value and unit"
        />
      ) : null}
      {photo ? (
        <AppText accessibilityLiveRegion="polite">Photo ready · {photo.name}</AppText>
      ) : null}
      {error ? (
        <AppText accessibilityRole="alert" style={{ color: tokens.destructive }}>
          {error}
        </AppText>
      ) : null}
      <AppButton
        label={photo ? "Retake photo" : "Take photo"}
        tone="quiet"
        onPress={() => void takePhoto()}
      />
      <AppButton
        label={step.kind === "value" ? "Save value" : "Save capture"}
        loading={pending}
        onPress={() => void save()}
      />
    </View>
  );
}

const styles = StyleSheet.create({ root: { gap: spacing.lg, padding: spacing.lg } });
