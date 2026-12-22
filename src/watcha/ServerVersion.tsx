// Version de Synapse en tête du menu de l'avatar (comme Ketesa).

import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import { Box, Typography } from "@mui/material";
import { useEffect, useState } from "react";
import { AppBar, Logout, UserMenu } from "react-admin";

import { watchaGet } from "./api";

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

const SynapseVersionItem = () => {
  const version = useSynapseVersion();
  if (!version) return null;
  // pas de MenuItem : le menu de react-admin ne voit pas notre copie de MUI (MenuListContext manquant, page plantée)
  return (
    <Box
      component="li"
      role="none"
      sx={{
        display: "flex",
        alignItems: "center",
        gap: 1.5,
        px: 2,
        py: 1,
        borderBottom: 1,
        borderColor: "divider",
        color: "text.secondary",
        whiteSpace: "nowrap",
      }}
    >
      <InfoOutlinedIcon fontSize="small" />
      <Typography variant="body2">Synapse {version}</Typography>
    </Box>
  );
};

export const WatchaAppBar = () => (
  <AppBar
    userMenu={
      <UserMenu>
        <SynapseVersionItem />
        <Logout />
      </UserMenu>
    }
  />
);
