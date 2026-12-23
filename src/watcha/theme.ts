import { merge } from "lodash";
import { defaultDarkTheme, defaultLightTheme, RaThemeOptions } from "react-admin";

// Watcha colours, taken from the Element "watcha" theme: turquoise accent hsl(180, 100%, 35%) and #15191e.
export const WATCHA_ACCENT = "#00b3b3";
export const WATCHA_ACCENT_TEXT = "#007a7a";
export const WATCHA_DARK = "#15191e";
const WATCHA_DARK_PAPER = "#1d2329";
const WATCHA_DARK_SIDEBAR = "#0e1114";

const sidebar = (background: string, color: string) => ({
  RaSidebar: {
    styleOverrides: {
      root: {
        "& .RaSidebar-fixed, & .MuiPaper-root": { backgroundColor: background, color },
        // the fixed menu is 100vh - app bar: once the bar hides on scroll, the docked column fills the gap below it
        "&.RaSidebar-docked, & .RaSidebar-docked": {
          height: "auto",
          alignSelf: "stretch",
          backgroundColor: background,
          // a wide table scrolls the page sideways: the menu stays at the left, above the content
          position: "sticky",
          left: 0,
          // RaLayout-content is a flex item with zIndex 2, later in the page
          zIndex: 3,
        },
      },
    },
  },
  RaMenuItemLink: {
    styleOverrides: {
      root: {
        color,
        "& .RaMenuItemLink-icon": { color: "inherit" },
        '&.RaMenuItemLink-active, &[aria-current="page"]': {
          color: WATCHA_ACCENT,
          fontWeight: 600,
          backgroundColor: "rgba(0, 179, 179, 0.12)",
          boxShadow: `inset 3px 0 0 ${WATCHA_ACCENT}`,
        },
        "&:hover": { backgroundColor: "rgba(255, 255, 255, 0.06)" },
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
    MuiCssBaseline: {
      styleOverrides: {
        "body > footer": { backgroundColor: `${WATCHA_DARK_PAPER} !important`, borderColor: "#2a3239 !important" },
        "body > footer a": { color: "#9aa4ae !important" },
      },
    },
    RaAppBar: { styleOverrides: { root: { "& .MuiToolbar-root": { backgroundColor: WATCHA_DARK_PAPER } } } },
  },
});
