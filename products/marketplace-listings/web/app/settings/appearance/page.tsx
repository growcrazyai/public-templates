"use client";

import { useTheme } from "next-themes";

import { Button } from "@/components/ui/button";
import { Icon, type IconName } from "@/components/ui/icon";

const choices = [
  { value: "light", label: "Light", description: "A bright, cool-neutral canvas.", icon: "sun" },
  { value: "dark", label: "Dark", description: "A low-light marketplace with clear contrast.", icon: "moon" },
  { value: "system", label: "System", description: "Follow the preference of this device.", icon: "monitor" },
] as const satisfies ReadonlyArray<{ value: string; label: string; description: string; icon: IconName }>;

export default function AppearanceSettingsPage() {
  const { theme, setTheme } = useTheme();
  return (
    <section className="rounded-xl border border-border bg-surface p-5 md:p-7">
      <h2 className="text-xl font-semibold">Appearance</h2>
      <p className="mt-2 text-sm text-muted-foreground">Choose the theme that keeps the marketplace comfortable.</p>
      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        {choices.map((choice) => (
          <Button aria-pressed={theme === choice.value} className="h-auto min-h-36 flex-col items-start justify-start whitespace-normal p-4 text-left" key={choice.value} onClick={() => setTheme(choice.value)} variant={theme === choice.value ? "primary" : "secondary"}>
            <Icon className="size-5" name={choice.icon} />
            <span className="mt-3 font-semibold">{choice.label}</span>
            <span className="text-xs font-normal leading-5 opacity-80">{choice.description}</span>
          </Button>
        ))}
      </div>
    </section>
  );
}
