// The whole Grafana dashboard in one kiosk iframe: Grafana starts once instead of once per panel.

import { Box, MenuItem, TextField } from "@mui/material";
import { useTheme } from "@mui/material/styles";
import { useState } from "react";
import { useTranslate } from "react-admin";

import { WatchaPage } from "./WatchaPage";
import { GRAFANA_INSTANCES, grafanaUrl } from "./prometheus";

const RANGES = ["now-1h", "now-6h", "now-24h", "now-7d", "now-30d"];

export const kioskUrl = (baseUrl: string, range: string, theme: string) => {
  const instance = GRAFANA_INSTANCES[baseUrl.replace(/\/+$/, "")];
  const params = new URLSearchParams({ orgId: "1", from: range, to: "now", theme });
  if (instance) params.set("var-instance", instance);
  return `${grafanaUrl(baseUrl)}/d/299792458/metriques-personnalisees-synapse?kiosk&_dash.hideTimePicker&_dash.hideVariables&_dash.hideLinks&${params.toString()}`;
};

export const DashboardKioskPage = () => {
  const translate = useTranslate();
  const theme = useTheme();
  const [range, setRange] = useState("now-24h");
  const baseUrl = localStorage.getItem("base_url") || "";

  return (
    <WatchaPage title="watcha.dashboard.kiosk.title" state="ready">
      <TextField
        select
        size="small"
        sx={{ minWidth: 220, mb: 2 }}
        label={translate("watcha.dashboard.range")}
        value={range}
        onChange={e => setRange(e.target.value)}
      >
        {RANGES.map(r => (
          <MenuItem key={r} value={r}>
            {translate(`watcha.dashboard.ranges.${r}`)}
          </MenuItem>
        ))}
      </TextField>
      <Box
        component="iframe"
        title={translate("watcha.dashboard.kiosk.title")}
        src={kioskUrl(baseUrl, range, theme.palette.mode)}
        sx={{
          display: "block",
          width: "100%",
          height: "calc(100vh - 220px)",
          minHeight: 600,
          border: 0,
          borderRadius: 1,
        }}
      />
    </WatchaPage>
  );
};

export default DashboardKioskPage;
