export type ThemeTokens = {
  canvas: string;
  sidebar: string;
  surface: string;
  surfaceRaised: string;
  foreground: string;
  mutedForeground: string;
  border: string;
  accent: string;
  accentStrong: string;
  accentSoft: string;
  accentForeground: string;
  destructive: string;
  destructiveStrong: string;
  destructiveForeground: string;
  success: string;
  focus: string;
  overlay: string;
};

export const lightTokens: ThemeTokens = {
  canvas: "#F3F6F5",
  sidebar: "#E9EFED",
  surface: "#FCFDFC",
  surfaceRaised: "#DFE8E5",
  foreground: "#18302E",
  mutedForeground: "#627572",
  border: "#CCD8D5",
  accent: "#19786D",
  accentStrong: "#105D55",
  accentSoft: "#D5EEE9",
  accentForeground: "#F8FFFD",
  destructive: "#B64032",
  destructiveStrong: "#8D2E25",
  destructiveForeground: "#FFF9F7",
  success: "#288755",
  focus: "#30A494",
  overlay: "rgba(12, 29, 27, 0.54)",
};

export const darkTokens: ThemeTokens = {
  canvas: "#12201F",
  sidebar: "#0C1918",
  surface: "#192B29",
  surfaceRaised: "#233937",
  foreground: "#E5EFED",
  mutedForeground: "#9DB3AF",
  border: "#36504C",
  accent: "#57C5B5",
  accentStrong: "#7CDBCE",
  accentSoft: "#17443F",
  accentForeground: "#09211E",
  destructive: "#E37565",
  destructiveStrong: "#F08E7E",
  destructiveForeground: "#2B100C",
  success: "#6FC896",
  focus: "#72D6C8",
  overlay: "rgba(1, 10, 9, 0.72)",
};

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const radii = { sm: 10, md: 16, lg: 24, pill: 999 } as const;
export const touchTarget = 48;
