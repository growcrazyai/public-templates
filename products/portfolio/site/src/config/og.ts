import { siteConfig } from "./site";

export const ogConfig = {
  background: [230, 225, 215] as [number, number, number],
  foreground: [28, 26, 23] as [number, number, number],
  accent: [181, 65, 45] as [number, number, number],
  eyebrow: siteConfig.name,
} as const;
