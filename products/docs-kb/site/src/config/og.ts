import { siteConfig } from "./site";

export const ogConfig = {
  background: [237, 239, 234] as [number, number, number],
  foreground: [22, 34, 31] as [number, number, number],
  accent: [32, 111, 90] as [number, number, number],
  eyebrow: siteConfig.name,
} as const;
