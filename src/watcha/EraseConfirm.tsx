import { Box, Typography } from "@mui/material";
import { useTranslate } from "react-admin";

/** Confirmation de la suppression d'un compte : ce que Synapse Watcha détruit réellement (`delete_external_accounts`). */
export const WatchaEraseConfirmContent = ({ count = 1 }: { count?: number }) => {
  const translate = useTranslate();
  const t = (key: string) => translate(`watcha.users.erase.${key}`, { smart_count: count });

  return (
    <Box>
      <Typography sx={{ fontWeight: 600, color: "error.main" }}>{t("irreversible")}</Typography>
      <Typography sx={{ mt: 1.5 }}>{t("removes")}</Typography>
      <Box component="ul" sx={{ mt: 0.5, mb: 1.5, pl: 3 }}>
        <li>{t("nextcloud")}</li>
        <li>{t("keycloak")}</li>
        <li>{t("synapse")}</li>
      </Box>
      <Typography variant="body2" color="text.secondary">
        {t("alternative")}
      </Typography>
    </Box>
  );
};
