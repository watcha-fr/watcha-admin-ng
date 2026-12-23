import { Alert, Box, CircularProgress, Stack, Typography } from "@mui/material";
import { ReactNode } from "react";
import { Title, useTranslate } from "react-admin";

import { LoadState } from "./api";

// Common frame of the Watcha pages: title (with optional actions beside it), loading, "module not installed" and load errors.
export const WatchaPage = ({
  title,
  state,
  error,
  actions,
  children,
}: {
  title: string;
  state: LoadState;
  error?: string;
  actions?: ReactNode;
  children?: ReactNode;
}) => {
  const translate = useTranslate();
  const label = translate(title, { smart_count: 1 });

  return (
    <Box sx={{ p: { xs: 1, sm: 2 }, maxWidth: 1400 }}>
      <Title title={label} />
      <Stack direction="row" sx={{ mb: 2, alignItems: "center", flexWrap: "wrap", gap: 2 }}>
        <Typography variant="h5">{label}</Typography>
        {actions}
      </Stack>
      {state === "loading" && <CircularProgress size={28} />}
      {state === "missing" && (
        <Typography color="text.secondary">{translate("watcha.module_not_installed")}</Typography>
      )}
      {state === "error" && <Alert severity="error">{error}</Alert>}
      {state === "ready" && children}
    </Box>
  );
};
