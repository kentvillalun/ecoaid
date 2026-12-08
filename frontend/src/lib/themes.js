export const THEMES = {
  FOREST_GREEN: {
    name: "Dahon",
    accent: "#14532D",
    accentHover: "#1f7a42",
    accentLight: "#EAF7E3",
    accentDark: "#092517",
  },
  OCEAN_TEAL: {
    name: "Dagat",
    accent: "#115E59",
    accentHover: "#0F766E",
    accentLight: "#CCFBF1",
    accentDark: "#0A3D3A",
  },
  SUNRISE_ORANGE: {
    name: "Takipsilim",
    accent: "#9A3412",
    accentHover: "#C2410C",
    accentLight: "#FFEDD5",
    accentDark: "#6B240C",
  },
  ROYAL_PURPLE: {
    name: "Ube",
    accent: "#7E22CE",
    accentHover: "#9333EA",
    accentLight: "#F3E8FF",
    accentDark: "#4A1573"
  },
  DEEP_MAROON: {
    name: "Rosas",
    accent: "#B91C1C",
    accentHover: "#DC2626",
    accentLight: "#FEE2E2",
    accentDark: "#5C1414"
  },
    EARTH_BROWN: {
    name: "Kape",
    accent: "#92400E",
    accentHover: "#B45309",
    accentLight: "#FEF3E2",
    accentDark: "#4A2107",
  },
  SUNFLOWER_GOLD: {
    name: "Palay",
    accent: "#854D0E",
    accentHover: "#A16207",
    accentLight: "#FEF9C3",
    accentDark: "#713F12",
  },
};

export const applyTheme = (themeKey) => {
  const theme = THEMES[themeKey];

  if (!theme) return;

  document.documentElement.style.setProperty("--color-accent", theme.accent)
  document.documentElement.style.setProperty("--color-accent-hover", theme.accentHover)
  document.documentElement.style.setProperty("--color-accent-light", theme.accentLight)
  document.documentElement.style.setProperty("--color-accent-dark", theme.accentDark)
}