import { merge } from "lodash";
import { defaultDarkTheme, defaultLightTheme, RaThemeOptions } from "react-admin";

// Watcha colours, taken from the Element "watcha" theme: turquoise accent hsl(180, 100%, 35%) and #15191e.
export const WATCHA_ACCENT = "#00b3b3";
const WATCHA_ACCENT_TEXT = "#007a7a";
export const WATCHA_DARK = "#15191e";
const WATCHA_DARK_PAPER = "#1d2329";
const WATCHA_DARK_SIDEBAR = "#0e1114";

const sidebar = (background: string, color: string) => ({
  RaSidebar: {
    styleOverrides: {
      root: {
        "& .RaSidebar-fixed, & .MuiPaper-root": { backgroundColor: background, color },
        "& .RaMenuItemLink-active": { color: WATCHA_ACCENT, borderLeft: `3px solid ${WATCHA_ACCENT}` },
        "& .MuiListItemIcon-root, & .MuiMenuItem-root": { color: "inherit" },
      },
    },
  },
});

export const watchaLightTheme: RaThemeOptions = merge({}, defaultLightTheme, {
  palette: {
    mode: "light",
    primary: { main: WATCHA_ACCENT_TEXT, contrastText: "#ffffff" },
    secondary: { main: WATCHA_DARK, contrastText: "#ffffff" },
    background: { default: "#f5f6f7" },
  },
  components: sidebar(WATCHA_DARK, "#e8ecef"),
});

export const watchaDarkTheme: RaThemeOptions = merge({}, defaultDarkTheme, {
  palette: {
    mode: "dark",
    primary: { main: WATCHA_ACCENT, contrastText: WATCHA_DARK },
    secondary: { main: "#9aa4ae" },
    background: { default: WATCHA_DARK, paper: WATCHA_DARK_PAPER },
    divider: "#2a3239",
  },
  components: {
    ...sidebar(WATCHA_DARK_SIDEBAR, "#e8ecef"),
    RaAppBar: { styleOverrides: { root: { "& .MuiToolbar-root": { backgroundColor: WATCHA_DARK_PAPER } } } },
  },
});
