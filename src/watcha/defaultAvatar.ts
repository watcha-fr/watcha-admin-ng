import type { Theme } from "@mui/material";

// Element's default avatar: compound decorative colours 1 to 6 (lime, cyan, fuchsia, purple, pink, orange).
const COLORS = {
  light: {
    bg: ["#e0f8d9", "#e3f5f8", "#faeefb", "#f1efff", "#ffecf0", "#ffefe4"],
    text: ["#005f00", "#00548c", "#822198", "#5d26cd", "#9f0850", "#9b2200"],
  },
  dark: {
    bg: ["#002600", "#001b4e", "#37004e", "#22006a", "#450018", "#470000"],
    text: ["#56c02c", "#21bacd", "#d991de", "#ad9cfe", "#fe84a2", "#f6913d"],
  },
};

// Same sum as compound-web's useIdColorHash, from 1 to 6.
export const colorIndexOf = (id: string) => (id.split("").reduce((sum, char) => sum + char.charCodeAt(0), 0) % 6) + 1;

const segmenter = typeof Intl !== "undefined" && "Segmenter" in Intl ? new Intl.Segmenter() : undefined;

// Same rule as Element's getInitialLetter: a leading @, # or + is skipped.
export const initialOf = (name?: string | null) => {
  if (!name) return undefined;
  const text = /^[@#+]./.test(name) ? name.slice(1) : name;
  const first = segmenter ? segmenter.segment(text)[Symbol.iterator]().next().value?.segment : Array.from(text)[0];
  return first?.toUpperCase();
};

export const defaultAvatarSx = (id: string) => (theme: Theme) => {
  const colors = COLORS[theme.palette.mode === "dark" ? "dark" : "light"];
  const index = colorIndexOf(id) - 1;
  return { bgcolor: colors.bg[index], color: colors.text[index], fontWeight: 600 };
};
