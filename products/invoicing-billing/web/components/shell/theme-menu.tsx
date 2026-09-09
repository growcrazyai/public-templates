"use client";

import { DropdownMenu } from "radix-ui";
import { useTheme } from "next-themes";

import { Button } from "@/components/ui/button";
import { Icon, type IconName } from "@/components/ui/icon";

const themes = [
  { value: "light", label: "Light", icon: "sun" },
  { value: "dark", label: "Dark", icon: "moon" },
  { value: "system", label: "System", icon: "monitor" },
] as const satisfies ReadonlyArray<{
  value: string;
  label: string;
  icon: IconName;
}>;

export function ThemeMenu() {
  const { setTheme } = useTheme();
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <Button aria-label="Choose theme" size="icon" variant="ghost">
          <Icon className="size-5" name="palette" />
        </Button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          className="border-border bg-surface shadow-dialog z-50 min-w-40 rounded-lg border p-1"
          sideOffset={8}
        >
          {themes.map((theme) => (
            <DropdownMenu.Item
              className="data-[highlighted]:bg-surface-raised flex min-h-10 cursor-default items-center gap-3 rounded-md px-3 text-sm outline-none"
              key={theme.value}
              onSelect={() => setTheme(theme.value)}
            >
              <Icon className="size-4" name={theme.icon} /> {theme.label}
            </DropdownMenu.Item>
          ))}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
