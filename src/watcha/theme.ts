import { createTheme, type Theme } from "@mui/material/styles";

import { darkTheme, lightTheme } from "../assets/theme";

// Watcha colours, taken from the Element "watcha" theme: turquoise accent hsl(180, 100%, 35%) and #15191e.
export const WATCHA_ACCENT = "#00b3b3";
const WATCHA_ACCENT_TEXT = "#007a7a";
export const WATCHA_DARK = "#15191e";
const WATCHA_DARK_SIDEBAR = "#0e1114";

const ring = "rgba(0, 179, 179, 0.35)";

export const watchaSidebarColor = (theme: Theme) => (theme.palette.mode === "dark" ? WATCHA_DARK_SIDEBAR : WATCHA_DARK);

const focusRing = { "&:focus-visible": { outline: "none", boxShadow: `0 0 0 3px ${ring}` } };

const accentComponents = {
  MuiButtonBase: { styleOverrides: { root: focusRing } },
  MuiOutlinedInput: { styleOverrides: { root: { borderRadius: 4, ...focusRing } } },
  MuiFilledInput: { styleOverrides: { root: focusRing } },
  MuiChip: { styleOverrides: { root: { borderRadius: 4, ...focusRing } } },
  MuiLink: { styleOverrides: { root: { borderRadius: 2, ...focusRing } } },
};

const sidebar = (background: string) => ({
  RaSidebar: {
    styleOverrides: { root: { "& .MuiPaper-root": { backgroundColor: `${background} !important`, color: "#FFFFFF" } } },
  },
});

const withButtonGlow = (theme: Theme) => ({
  MuiButton: {
    styleOverrides: {
      root: {
        ...((theme.components?.MuiButton?.styleOverrides?.root as (p: { theme: Theme }) => object)?.({ theme }) ?? {}),
        "&:hover": { boxShadow: "0 0 16px rgba(0, 179, 179, 0.25)" },
      },
    },
  },
});

export const watchaLightTheme = createTheme(lightTheme, {
  palette: {
    primary: lightTheme.palette.augmentColor({ color: { main: WATCHA_ACCENT_TEXT } }),
    secondary: lightTheme.palette.augmentColor({ color: { main: WATCHA_DARK } }),
    info: lightTheme.palette.augmentColor({ color: { main: WATCHA_ACCENT_TEXT } }),
  },
  components: { ...accentComponents, ...sidebar(WATCHA_DARK), ...withButtonGlow(lightTheme) },
});

export const watchaDarkTheme = createTheme(darkTheme, {
  palette: {
    primary: darkTheme.palette.augmentColor({ color: { main: WATCHA_ACCENT } }),
    secondary: darkTheme.palette.augmentColor({ color: { main: "#9aa4ae" } }),
    info: darkTheme.palette.augmentColor({ color: { main: WATCHA_ACCENT } }),
    background: { default: WATCHA_DARK, paper: "#1d2329" },
    divider: "#2a3239",
  },
  components: {
    ...accentComponents,
    ...sidebar(WATCHA_DARK_SIDEBAR),
    ...withButtonGlow(darkTheme),
    MuiAppBar: { styleOverrides: { root: { boxShadow: "none", borderBottom: "1px solid #2a3239" } } },
  },
});
