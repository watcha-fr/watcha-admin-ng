// Version de Synapse dans un pied de page discret, en bas de l'écran.

import { Box } from "@mui/material";
import { useEffect, useState } from "react";

import { watchaGet } from "./api";

export const FOOTER_HEIGHT = 24;

export const useSynapseVersion = () => {
  const [version, setVersion] = useState<string>();
  useEffect(() => {
    let alive = true;
    watchaGet<{ server_version: string }>("/_synapse/admin/v1/server_version")
      .then(res => alive && setVersion(res.server_version))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);
  return version;
};

export const SynapseVersionFooter = () => {
  const version = useSynapseVersion();
  if (!version) return null;
  return (
    <Box
      component="footer"
      sx={{
        position: "fixed",
        left: 0,
        right: 0,
        bottom: 0,
        height: FOOTER_HEIGHT,
        lineHeight: `${FOOTER_HEIGHT}px`,
        px: 2,
        fontSize: "0.75rem",
        color: "text.secondary",
        bgcolor: "background.default",
        borderTop: 1,
        borderColor: "divider",
        zIndex: theme => theme.zIndex.appBar,
      }}
    >
      Synapse {version}
    </Box>
  );
};
