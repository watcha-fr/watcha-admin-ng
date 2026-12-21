import { Alert, Box, CircularProgress, Typography } from "@mui/material";
import { ReactNode } from "react";
import { Title, useTranslate } from "react-admin";

import { useDocTitle } from "../components/hooks/useDocTitle";
import { LoadState } from "./api";

// Common frame of the Watcha pages: title, loading, "module not installed" and load errors.
export const WatchaPage = ({
  title,
  state,
  error,
  children,
}: {
  title: string;
  state: LoadState;
  error?: string;
  children?: ReactNode;
}) => {
  const translate = useTranslate();
  const label = translate(title, { smart_count: 1 });
  useDocTitle(label);

  return (
    <Box sx={{ p: { xs: 1, sm: 2 }, maxWidth: 1400 }}>
      <Title title={label} />
      <Typography variant="h5" sx={{ mb: 2 }}>
        {label}
      </Typography>
      {state === "loading" && <CircularProgress size={28} />}
      {state === "missing" && (
        <Typography color="text.secondary">{translate("watcha.module_not_installed")}</Typography>
      )}
      {state === "error" && <Alert severity="error">{error}</Alert>}
      {state === "ready" && children}
    </Box>
  );
};
