// Dashboard drawn by the console itself from the instance's Prometheus: no Grafana application in the page.

import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import ErrorIcon from "@mui/icons-material/Error";
import { Alert, Box, Card, CardContent, Grid, MenuItem, Skeleton, TextField, Typography } from "@mui/material";
import { useTheme } from "@mui/material/styles";
import { PieChart } from "@mui/x-charts/PieChart";
import { ChartsReferenceLine } from "@mui/x-charts/ChartsReferenceLine";
import { LineChart, lineClasses } from "@mui/x-charts/LineChart";
import { useEffect, useState } from "react";
import { useLocale, useTranslate } from "react-admin";

import { WATCHA_ACCENT, WATCHA_ACCENT_TEXT } from "./theme";
import { WatchaPage } from "./WatchaPage";
import { Prometheus, Series, connectPrometheus, lastValue, rateWindow, stepFor } from "./prometheus";

// Reference categorical palette (validated, fixed order), light and dark steps.
const PALETTE = {
  light: ["#257de0", "#f47230", "#00b894", "#f2a600", "#ee7fac", "#008a17", "#6a4ce2", "#ec4647"],
  dark: ["#338ced", "#e76624", "#00a888", "#d28e05", "#e24d8b", "#0aac23", "#9887ef", "#eb6263"],
};

const RANGES: Record<string, number> = {
  "now-1h": 3600,
  "now-6h": 6 * 3600,
  "now-24h": 24 * 3600,
  "now-7d": 7 * 86400,
  "now-30d": 30 * 86400,
};

type Unit = "count" | "percent" | "bytes" | "bytes_per_second";

// negate : courbe tracée sous l'axe (émission en miroir de la réception, comme Grafana)
type Query = { expr: string; label?: string; negate?: boolean; legend?: (metric: Record<string, string>) => string };

// mirror : axe symétrique, zéro au centre, valeurs affichées sans signe
// max : haut d'axe minimal (élargi si une courbe dépasse) ; threshold : seuil en rouge ; area : dessous rempli ;
// brand : première courbe en turquoise Watcha
type LinePanel = {
  key: string;
  unit: Unit;
  mirror?: boolean;
  max?: number;
  threshold?: number;
  area?: boolean;
  brand?: boolean;
  queries: (instance: string, window: string) => Query[];
};

const LINE_PANELS: LinePanel[] = [
  {
    key: "cpu",
    unit: "percent",
    max: 1.5,
    threshold: 1,
    area: true,
    brand: true,
    queries: (i, w) => [
      {
        expr: `rate(process_cpu_seconds_total{instance="${i}"}[${w}])`,
        legend: m => [m.job, m.index].filter(Boolean).join(" "),
      },
    ],
  },
  {
    key: "memory",
    unit: "bytes",
    queries: i => [{ expr: `sum by (job) (process_resident_memory_bytes{instance="${i}"})`, legend: m => m.job }],
  },
  {
    key: "bandwidth",
    unit: "bytes_per_second",
    mirror: true,
    queries: () => [
      {
        expr: 'instance:node_network_receive_bytes_excluding_lo:rate1m{job="node"}',
        label: "watcha.dashboard.charts.received",
      },
      {
        expr: 'instance:node_network_transmit_bytes_excluding_lo:rate1m{job="node"}',
        label: "watcha.dashboard.charts.sent",
        negate: true,
      },
    ],
  },
  { key: "dau", unit: "count", queries: i => [{ expr: `synapse_active_users_5m{instance="${i}"}` }] },
  { key: "jitsi", unit: "count", queries: i => [{ expr: `synapse_jitsi_calls{instance="${i}"}` }] },
  { key: "documents", unit: "count", queries: () => [{ expr: "sum(nextcloud_files_total)" }] },
  {
    key: "share_type",
    unit: "count",
    queries: () => [{ expr: "sum by (type) (nextcloud_shares_total)", legend: m => m.type }],
  },
  {
    key: "federated_share",
    unit: "count",
    queries: () => [{ expr: "sum by (direction) (nextcloud_shares_federated_total)", legend: m => m.direction }],
  },
];

// parts d'un tout (types de salons, d'espaces, plateformes) : affichées en camembert
type BarPanel = { key: string; bars: { metric: string; label: string }[] };

const BAR_PANELS: BarPanel[] = [
  {
    key: "rooms",
    bars: [
      { metric: "synapse_rooms_public", label: "watcha.dashboard.charts.public_rooms" },
      { metric: "synapse_rooms_private", label: "watcha.dashboard.charts.private_rooms" },
      { metric: "synapse_rooms_dm", label: "watcha.dashboard.charts.direct_messages" },
    ],
  },
  {
    key: "spaces",
    bars: [
      { metric: "synapse_spaces_public", label: "watcha.dashboard.charts.public_spaces" },
      { metric: "synapse_spaces_private", label: "watcha.dashboard.charts.private_spaces" },
    ],
  },
  {
    key: "usage",
    bars: [
      { metric: "synapse_web_users", label: "Web" },
      { metric: "synapse_android_users", label: "Android" },
      { metric: "synapse_ios_users", label: "iOS" },
    ],
  },
];

const MAX_SERIES = 8;

const formatter = (unit: Unit, locale: string) => {
  const number = (value: number, digits = 0) =>
    value.toLocaleString(locale, { maximumFractionDigits: digits, minimumFractionDigits: 0 });
  const bytes = (value: number) => {
    const units = ["o", "Ko", "Mo", "Go", "To"];
    let index = 0;
    while (Math.abs(value) >= 1024 && index < units.length - 1) {
      value /= 1024;
      index++;
    }
    return `${number(value, value < 10 ? 1 : 0)} ${units[index]}`;
  };
  return (value: number | null) => {
    if (value === null || Number.isNaN(value)) return "-";
    if (unit === "percent") return `${number(value * 100, 1)} %`;
    if (unit === "bytes") return bytes(value);
    if (unit === "bytes_per_second") return `${bytes(value)}/s`;
    return number(value, value < 10 ? 1 : 0);
  };
};

type Curve = { label: string; data: (number | null)[] };
type LineData = { times: Date[]; curves: Curve[] };

// Aligns every series on the union of their timestamps; past MAX_SERIES, the smallest fold into "Others".
export const toLineData = (series: { label: string; values: [number, string][] }[], others: string): LineData => {
  const stamps = [...new Set(series.flatMap(s => s.values.map(([t]) => t)))].sort((a, b) => a - b);
  const index = new Map(stamps.map((t, i) => [t, i]));
  let curves: Curve[] = series.map(s => {
    const data: (number | null)[] = stamps.map(() => null);
    s.values.forEach(([t, v]) => {
      data[index.get(t)!] = Number(v);
    });
    return { label: s.label, data };
  });
  if (curves.length > MAX_SERIES) {
    const mean = (c: Curve) => c.data.reduce<number>((sum, v) => sum + (v ?? 0), 0);
    curves.sort((a, b) => mean(b) - mean(a));
    const rest = curves.slice(MAX_SERIES - 1);
    curves = [
      ...curves.slice(0, MAX_SERIES - 1),
      { label: others, data: stamps.map((_, i) => rest.reduce<number>((sum, c) => sum + (c.data[i] ?? 0), 0)) },
    ];
  }
  return { times: stamps.map(t => new Date(t * 1000)), curves };
};

const ChartCard = ({ title, loading, children }: { title: string; loading: boolean; children: React.ReactNode }) => (
  <Card variant="outlined" sx={{ height: "100%" }}>
    <CardContent>
      <Typography variant="subtitle2" color="text.secondary" gutterBottom>
        {title}
      </Typography>
      {loading ? <Skeleton variant="rectangular" height={240} /> : children}
    </CardContent>
  </Card>
);

const Tile = ({ label, value, icon }: { label: string; value: React.ReactNode; icon?: React.ReactNode }) => (
  <Card variant="outlined" sx={{ height: "100%" }}>
    <CardContent>
      <Typography variant="subtitle2" color="text.secondary">
        {label}
      </Typography>
      <Box sx={{ display: "flex", alignItems: "center", gap: 1, mt: 0.5 }}>
        {icon}
        <Typography variant="h4" component="div">
          {value}
        </Typography>
      </Box>
    </CardContent>
  </Card>
);

type Loaded = {
  lines: Record<string, LineData>;
  bars: Record<string, { label: string; value: number }[]>;
  tiles: { users?: number; partners?: number; active?: number; push?: number };
};

const loadAll = async (prom: Prometheus, seconds: number, translate: (key: string) => string): Promise<Loaded> => {
  const end = Math.floor(Date.now() / 1000);
  const step = stepFor(seconds);
  const window = rateWindow(step);
  const i = prom.instance;
  const others = translate("watcha.dashboard.charts.others");

  const lineEntries = await Promise.all(
    LINE_PANELS.map(async panel => {
      const results = await Promise.all(
        panel.queries(i, window).map(async query => {
          const series: Series[] = await prom.range(query.expr, end - seconds, end, step).catch(() => []);
          return series.map(s => ({
            label: query.label
              ? translate(query.label)
              : query.legend
                ? query.legend(s.metric) || translate(`watcha.dashboard.panels.${panel.key}`)
                : translate(`watcha.dashboard.panels.${panel.key}`),
            values: query.negate ? s.values.map(([t, v]): [number, string] => [t, String(-Number(v))]) : s.values,
          }));
        })
      );
      return [panel.key, toLineData(results.flat(), others)] as const;
    })
  );

  const instant = async (expr: string) => lastValue(await prom.instant(expr).catch(() => []));
  const barEntries = await Promise.all(
    BAR_PANELS.map(
      async panel =>
        [
          panel.key,
          await Promise.all(
            panel.bars.map(async bar => ({
              label: bar.label.startsWith("watcha.") ? translate(bar.label) : bar.label,
              value: (await instant(`${bar.metric}{instance="${i}"}`)) ?? 0,
            }))
          ),
        ] as const
    )
  );

  const [users, partners, active, push] = await Promise.all([
    instant(`synapse_total_users{instance="${i}"}`),
    instant(`synapse_partner_users{instance="${i}"}`),
    instant(`synapse_active_users_5m{instance="${i}"}`),
    instant(`synapse_sygnal_up{instance="${i}"}`),
  ]);

  return {
    lines: Object.fromEntries(lineEntries),
    bars: Object.fromEntries(barEntries),
    tiles: { users, partners, active, push },
  };
};

export const DashboardChartsPage = () => {
  const translate = useTranslate();
  const locale = useLocale();
  const theme = useTheme();
  const colors = PALETTE[theme.palette.mode];
  const [range, setRange] = useState("now-24h");
  const [prom, setProm] = useState<Prometheus>();
  const [data, setData] = useState<Loaded>();
  const [error, setError] = useState(false);
  const baseUrl = localStorage.getItem("base_url") || "";

  useEffect(() => {
    connectPrometheus(baseUrl).then(setProm, () => setError(true));
  }, [baseUrl]);

  useEffect(() => {
    if (!prom) return;
    let alive = true;
    setData(undefined);
    loadAll(prom, RANGES[range], translate).then(
      loaded => alive && setData(loaded),
      () => alive && setError(true)
    );
    return () => {
      alive = false;
    };
  }, [prom, range, translate]);

  const count = formatter("count", locale);
  const timeFormat = (date: Date) =>
    RANGES[range] > 86400
      ? date.toLocaleDateString(locale, { day: "2-digit", month: "2-digit" })
      : date.toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" });
  const loading = !data;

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
        {Object.keys(RANGES).map(r => (
          <MenuItem key={r} value={r}>
            {translate(`watcha.dashboard.ranges.${r}`)}
          </MenuItem>
        ))}
      </TextField>
      {error ? (
        <Alert severity="warning">{translate("watcha.dashboard.charts.unavailable")}</Alert>
      ) : (
        <Grid container spacing={2}>
          <Grid size={{ xs: 6, md: 3 }}>
            <Tile
              label={translate("watcha.dashboard.panels.users")}
              value={loading ? "…" : count(data.tiles.users ?? null)}
            />
          </Grid>
          <Grid size={{ xs: 6, md: 3 }}>
            <Tile
              label={translate("watcha.dashboard.charts.partners")}
              value={loading ? "…" : count(data.tiles.partners ?? null)}
            />
          </Grid>
          <Grid size={{ xs: 6, md: 3 }}>
            <Tile
              label={translate("watcha.dashboard.charts.active_now")}
              value={loading ? "…" : count(data.tiles.active ?? null)}
            />
          </Grid>
          <Grid size={{ xs: 6, md: 3 }}>
            <Tile
              label={translate("watcha.dashboard.panels.mobile_notifications")}
              icon={
                loading || data.tiles.push === undefined ? undefined : data.tiles.push > 0 ? (
                  <CheckCircleIcon color="success" />
                ) : (
                  <ErrorIcon color="error" />
                )
              }
              value={
                loading
                  ? "…"
                  : data.tiles.push === undefined
                    ? "-"
                    : translate(data.tiles.push > 0 ? "watcha.dashboard.charts.up" : "watcha.dashboard.charts.down")
              }
            />
          </Grid>

          {LINE_PANELS.map(panel => {
            const line = data?.lines[panel.key];
            const raw = formatter(panel.unit, locale);
            const format = panel.mirror ? (v: number | null) => (v == null ? raw(v) : raw(Math.abs(v))) : raw;
            const highest = Math.max(0, ...(line?.curves.flatMap(c => c.data.map(v => Math.abs(v ?? 0))) ?? []));
            const peak = panel.mirror ? 1.2 * Math.max(1, highest) : undefined;
            const top = panel.max !== undefined ? Math.max(panel.max, 1.1 * highest) : undefined;
            const brand = theme.palette.mode === "dark" ? WATCHA_ACCENT : WATCHA_ACCENT_TEXT;
            const curveColor = (index: number) => (panel.brand ? (index === 0 ? brand : colors[index]) : colors[index]);
            return (
              <Grid key={panel.key} size={{ xs: 12, lg: 6 }}>
                <ChartCard title={translate(`watcha.dashboard.panels.${panel.key}`)} loading={loading}>
                  {line && line.times.length ? (
                    <LineChart
                      height={240}
                      hideLegend={line.curves.length < 2}
                      xAxis={[{ data: line.times, scaleType: "time", valueFormatter: timeFormat }]}
                      yAxis={[
                        {
                          valueFormatter: (v: number) => format(v),
                          width: 72,
                          ...(peak !== undefined && { min: -peak, max: peak }),
                          ...(top !== undefined && { min: 0, max: top }),
                        },
                      ]}
                      series={line.curves.map((curve, index) => ({
                        data: curve.data,
                        label: curve.label,
                        color: curveColor(index),
                        area: panel.area,
                        showMark: false,
                        valueFormatter: (v: number | null) => format(v),
                      }))}
                      grid={{ horizontal: true }}
                      sx={{ [`& .${lineClasses.area}`]: { fillOpacity: 0.15 } }}
                    >
                      {panel.threshold !== undefined && (
                        <ChartsReferenceLine
                          y={panel.threshold}
                          label={format(panel.threshold)}
                          labelAlign="end"
                          lineStyle={{ stroke: theme.palette.error.main, strokeDasharray: "6 4" }}
                          labelStyle={{ fill: theme.palette.error.main, fontSize: 11 }}
                        />
                      )}
                    </LineChart>
                  ) : (
                    <Typography color="text.secondary">{translate("watcha.dashboard.charts.no_data")}</Typography>
                  )}
                </ChartCard>
              </Grid>
            );
          })}

          {BAR_PANELS.map(panel => {
            const bars = data?.bars[panel.key] ?? [];
            const total = bars.reduce((sum, b) => sum + b.value, 0);
            return (
              <Grid key={panel.key} size={{ xs: 12, md: 4 }}>
                <ChartCard title={translate(`watcha.dashboard.panels.${panel.key}`)} loading={loading}>
                  {total > 0 ? (
                    <PieChart
                      height={200}
                      series={[
                        {
                          data: bars.map((b, index) => ({
                            id: b.label,
                            label: b.label,
                            value: b.value,
                            color: colors[index],
                          })),
                          innerRadius: 0,
                          paddingAngle: 1,
                          cornerRadius: 4,
                          arcLabel: item => `${Math.round((item.value / total) * 100)} %`,
                          arcLabelMinAngle: 20,
                          valueFormatter: item => `${count(item.value)} (${Math.round((item.value / total) * 100)} %)`,
                        },
                      ]}
                    />
                  ) : (
                    <Typography color="text.secondary">{translate("watcha.dashboard.charts.no_data")}</Typography>
                  )}
                </ChartCard>
              </Grid>
            );
          })}
        </Grid>
      )}
    </WatchaPage>
  );
};

export default DashboardChartsPage;
