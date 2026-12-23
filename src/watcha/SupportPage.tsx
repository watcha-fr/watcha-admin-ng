// Support page: opens the Zammad portal in a new tab, where the admins sign in with the server's support account.

import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import SupportAgentIcon from "@mui/icons-material/SupportAgent";
import { Alert, Box, Button, Card, CardContent, Typography } from "@mui/material";
import { useTranslate } from "react-admin";

import { supportUrl } from "./support";
import { WatchaPage } from "./WatchaPage";

export const useSupportUrl = () => supportUrl(localStorage.getItem("base_url"));

export const SupportPage = () => {
  const translate = useTranslate();
  const url = useSupportUrl();
  return (
    <WatchaPage title="watcha.support.title" state="ready">
      {url ? (
        <Card variant="outlined" sx={{ maxWidth: 720 }}>
          <CardContent sx={{ display: "flex", gap: 2, alignItems: "flex-start" }}>
            <SupportAgentIcon color="primary" sx={{ fontSize: 40, mt: 0.5 }} />
            <Box>
              <Typography variant="h6" gutterBottom>
                {translate("watcha.support.heading")}
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                {translate("watcha.support.description")}
              </Typography>
              <Button
                variant="contained"
                endIcon={<OpenInNewIcon />}
                href={url}
                target="_blank"
                rel="noopener noreferrer"
              >
                {translate("watcha.support.open")}
              </Button>
            </Box>
          </CardContent>
        </Card>
      ) : (
        <Alert severity="info">{translate("watcha.support.unavailable")}</Alert>
      )}
    </WatchaPage>
  );
};

export default SupportPage;
