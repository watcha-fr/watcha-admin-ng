// Version de Synapse en tête du menu de l'avatar (comme Ketesa).

import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import { ListItemIcon, ListItemText, MenuItem } from "@mui/material";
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
  // pas de fragment : MUI 9 exige que chaque MenuItem soit un enfant direct du menu
  return (
    <MenuItem dense divider sx={{ pointerEvents: "none" }}>
      <ListItemIcon>
        <InfoOutlinedIcon fontSize="small" />
      </ListItemIcon>
      <ListItemText primary={`Synapse ${version}`} />
    </MenuItem>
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
