import { Card, CardContent, Grid, MenuItem, Skeleton, TextField } from "@mui/material";
import { useEffect, useState } from "react";
import { useTranslate } from "react-admin";

import { WatchaPage } from "./WatchaPage";

const PANELS: { key: string; id: number }[] = [
  { key: "cpu", id: 105 },
  { key: "memory", id: 106 },
  { key: "bandwidth", id: 117 },
  { key: "users", id: 101 },
  { key: "dau", id: 102 },
  { key: "rooms", id: 103 },
  { key: "spaces", id: 104 },
  { key: "documents", id: 108 },
  { key: "share_type", id: 114 },
  { key: "federated_share", id: 115 },
  { key: "jitsi", id: 109 },
  { key: "mobile_notifications", id: 110 },
  { key: "usage", id: 107 },
];

const PANELS_AT_ONCE = 2;

const RANGES = ["now-1h", "now-6h", "now-24h", "now-7d", "now-30d"];

// Instances whose Grafana serves several servers: the panel must name its instance.
const INSTANCES: Record<string, string> = {
  "https://discuter-mdl-core.territoirenumeriqueouvert.org": "discuter-mdl",
  "https://discuter-core.territoirenumeriqueouvert.org": "discuter-sitiv",
  "https://discuter-vdl-core.territoirenumeriqueouvert.org": "discuter-vdl",
};

export const panelUrl = (baseUrl: string, panelId: number, range: string) => {
  const base = baseUrl.replace(/\/+$/, "");
  const grafana = base.replace("-core", "-dashboard");
  const instance = INSTANCES[base];
  const params = new URLSearchParams({ orgId: "1", panelId: String(panelId), from: range, to: "now" });
  if (instance) params.set("var-instance", instance);
  return `${grafana}/d-solo/299792458/metriques-personnalisees-synapse?${params.toString()}`;
};

export const DashboardPage = () => {
  const translate = useTranslate();
  const [range, setRange] = useState("now-24h");
  // Grafana shares the console's process (same site): loading every panel at once freezes the menu.
  const [loaded, setLoaded] = useState(0);
  useEffect(() => setLoaded(0), [range]);
  const baseUrl = localStorage.getItem("base_url") || "";

  return (
    <WatchaPage title="watcha.dashboard.title" state="ready">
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
      <Grid container spacing={2}>
        {PANELS.map((panel, index) => (
          <Grid key={panel.key} size={{ xs: 12, lg: 6 }}>
            <Card variant="outlined">
              <CardContent sx={{ p: 1, "&:last-child": { pb: 1 } }}>
                {index < loaded + PANELS_AT_ONCE ? (
                  <iframe
                    title={translate(`watcha.dashboard.panels.${panel.key}`)}
                    src={panelUrl(baseUrl, panel.id, range)}
                    loading="lazy"
                    width="100%"
                    height="300"
                    style={{ border: 0, display: "block" }}
                    onLoad={() => setLoaded(count => Math.max(count, index + 1))}
                  />
                ) : (
                  <Skeleton variant="rectangular" height={300} />
                )}
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>
    </WatchaPage>
  );
};

export default DashboardPage;
