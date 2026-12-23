import SaveIcon from "@mui/icons-material/Save";
import { Alert, Box, Button, Card, CardContent, CircularProgress, Stack, Typography } from "@mui/material";
import { ReactNode } from "react";
import { Title, Toolbar, TopToolbar, useTranslate } from "react-admin";

import { LoadState } from "./api";

// Common frame of the Watcha pages, laid out like the react-admin lists and forms: the title only in the top bar,
// filters on the left and buttons on the right above the content, the content in a card.
export const WatchaPage = ({
  title,
  state,
  error,
  filters,
  actions,
  bare = false,
  children,
}: {
  title: string;
  state: LoadState;
  error?: string;
  filters?: ReactNode;
  actions?: ReactNode;
  // the dashboard lays out its own cards
  bare?: boolean;
  children?: ReactNode;
}) => {
  const translate = useTranslate();
  const label = translate(title, { smart_count: 1 });

  const content =
    state === "loading" ? (
      <CardContent>
        <CircularProgress size={28} />
      </CardContent>
    ) : state === "missing" ? (
      <CardContent>
        <Typography color="text.secondary">{translate("watcha.module_not_installed")}</Typography>
      </CardContent>
    ) : state === "error" ? (
      <CardContent>
        <Alert severity="error">{error}</Alert>
      </CardContent>
    ) : (
      children
    );

  return (
    <Box>
      <Title title={label} />
      {(filters || actions) && (
        <Stack direction="row" sx={{ alignItems: "center", flexWrap: "wrap", gap: 2, minHeight: 64 }}>
          {filters}
          <Box sx={{ flexGrow: 1 }} />
          {actions && <TopToolbar>{actions}</TopToolbar>}
        </Stack>
      )}
      {bare && state === "ready" ? content : <Card sx={{ mt: filters || actions ? 0 : 2 }}>{content}</Card>}
    </Box>
  );
};

// Bottom bar of a settings form, like the react-admin edit forms.
export const WatchaSaveToolbar = ({ onSave, saving }: { onSave: () => void; saving: boolean }) => {
  const translate = useTranslate();
  return (
    <Toolbar>
      <Button variant="contained" startIcon={<SaveIcon />} onClick={onSave} disabled={saving}>
        {translate("ra.action.save")}
      </Button>
    </Toolbar>
  );
};
