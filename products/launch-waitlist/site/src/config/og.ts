import { siteConfig } from "./site";

export const ogConfig = {
  background: [233, 228, 216] as [number, number, number],
  foreground: [23, 34, 27] as [number, number, number],
  accent: [213, 82, 50] as [number, number, number],
  eyebrow: siteConfig.name,
} as const;
