export const colorTokens = {
  light: {
    canvas: "#f6f6f2",
    surface: "#ffffff",
    surfaceSubtle: "#efefe9",
    surfaceElevated: "#ffffff",
    foreground: "#1b1c19",
    muted: "#64665f",
    subtle: "#8a8c83",
    border: "#e1e2da",
    borderStrong: "#c9cbc0",
    accent: "#256d5b",
    accentSoft: "#e2f0ec",
    accentContrast: "#ffffff",
    danger: "#b42318",
    warning: "#b54708",
    success: "#067647",
    info: "#175cd3",
  },
  dark: {
    canvas: "#10110f",
    surface: "#161714",
    surfaceSubtle: "#1c1d19",
    surfaceElevated: "#20211d",
    foreground: "#f1f2ec",
    muted: "#a7a99f",
    subtle: "#7f8177",
    border: "#2a2c26",
    borderStrong: "#3b3e35",
    accent: "#82cbb9",
    accentSoft: "#17332c",
    accentContrast: "#0c1f1a",
    danger: "#f97066",
    warning: "#fdb022",
    success: "#75e0a7",
    info: "#84adff",
  },
} as const;

export const radiusTokens = {
  sm: "0.5rem",
  md: "0.75rem",
  lg: "1rem",
  xl: "1.375rem",
  full: "9999px",
} as const;

export const spacingTokens = {
  1: "0.25rem",
  2: "0.5rem",
  3: "0.75rem",
  4: "1rem",
  5: "1.25rem",
  6: "1.5rem",
  8: "2rem",
  10: "2.5rem",
  12: "3rem",
} as const;

export const typographyTokens = {
  sans: '"Inter", "SF Pro Text", "Segoe UI", system-ui, -apple-system, sans-serif',
  mono: '"JetBrains Mono", "SFMono-Regular", Consolas, "Liberation Mono", monospace',
} as const;

export const tokens = {
  colors: colorTokens,
  radius: radiusTokens,
  spacing: spacingTokens,
  typography: typographyTokens,
} as const;

export type ThemeMode = keyof typeof colorTokens;
