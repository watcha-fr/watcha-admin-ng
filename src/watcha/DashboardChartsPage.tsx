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

// Watcha turquoise first, then the reference categorical palette (fixed order) without its teal, too close to it.
const PALETTE = {
  light: [WATCHA_ACCENT_TEXT, "#257de0", "#f47230", "#f2a600", "#ee7fac", "#008a17", "#6a4ce2", "#ec4647"],
  dark: [WATCHA_ACCENT, "#338ced", "#e76624", "#d28e05", "#e24d8b", "#0aac23", "#9887ef", "#eb6263"],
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
// max : haut d'axe minimal (élargi si une courbe dépasse) ; threshold : seuil en rouge ;
// hideZero : courbes toujours nulles retirées (types de partage inutilisés, comme Talk)
type LinePanel = {
  key: string;
  unit: Unit;
  mirror?: boolean;
  hideZero?: boolean;
  max?: number;
  threshold?: number;
  queries: (instance: string, window: string) => Query[];
};

const LINE_PANELS: LinePanel[] = [
  {
    key: "cpu",
    unit: "percent",
    max: 1.5,
    threshold: 1,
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
    hideZero: true,
    // « link » compte tous les liens publics, « authlink » ceux protégés par mot de passe : on garde des parts disjointes.
    // Les partages de groupe se séparent en salons Watcha / groupes ordinaires quand Synapse les publie
    // (synapse_nextcloud_group_shares, compté par le connecteur), sinon le total de Nextcloud, étiqueté comme les
    // groupes ordinaires pour former une seule série quand la métrique apparaît en cours de période.
    queries: i => [
      {
        expr: 'sum by (type) (nextcloud_shares_total{type!~"link|group"})',
        legend: m => `watcha.dashboard.charts.shares.${m.type}`,
      },
      {
        expr:
          `sum by (kind) (synapse_nextcloud_group_shares{instance="${i}"})` +
          ' or on() label_replace(sum(nextcloud_shares_total{type="group"}), "kind", "other", "", "")',
        legend: m => `watcha.dashboard.charts.shares.${m.kind === "room" ? "watcha_room" : "group"}`,
      },
      {
        expr: 'sum(nextcloud_shares_total{type="link"}) - sum(nextcloud_shares_total{type="authlink"})',
        label: "watcha.dashboard.charts.shares.openlink",
      },
    ],
  },
  {
    key: "federated_share",
    unit: "count",
    queries: () => [
      {
        expr: "sum by (direction) (nextcloud_shares_federated_total)",
        legend: m => `watcha.dashboard.charts.federated.${m.direction}`,
      },
    ],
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
      {loading ? <Skeleton variant="rectangular" height={320} /> : children}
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

// Like Grafana: from zero with headroom above the highest point; a flat curve sits in the middle;
// mirrored panels are symmetric around zero.
export const yDomain = (curves: Curve[], panel: Pick<LinePanel, "mirror" | "max">) => {
  const values = curves.flatMap(c => c.data.filter((v): v is number => v !== null && !Number.isNaN(v)));
  const highest = Math.max(0, ...values.map(Math.abs));
  if (panel.mirror) {
    const peak = 1.2 * Math.max(1, highest);
    return { min: -peak, max: peak };
  }
  if (panel.max !== undefined) return { min: 0, max: Math.max(panel.max, 1.1 * highest) };
  if (highest === 0) return { min: 0, max: 1 };
  const flat = Math.min(...values) === highest;
  return { min: 0, max: flat ? 2 * highest : 1.2 * highest };
};

type LegendItem = { id: string; label: string; color: string; value?: string };

// Legend whose hovered entry highlights its curve or slice (the charts' own legend has no hover).
const HoverLegend = ({
  items,
  onHover,
  column,
}: {
  items: LegendItem[];
  onHover: (index: number | null) => void;
  column?: boolean;
}) => (
  <Box
    component="ul"
    onMouseLeave={() => onHover(null)}
    sx={{
      display: "flex",
      flexDirection: column ? "column" : "row",
      flexWrap: "wrap",
      justifyContent: "center",
      gap: column ? 0.5 : 1.5,
      listStyle: "none",
      p: 0,
      m: 0,
      mb: column ? 0 : 1,
    }}
  >
    {items.map((item, index) => (
      <Box
        component="li"
        key={item.id}
        onMouseEnter={() => onHover(index)}
        sx={{
          display: "flex",
          alignItems: "center",
          gap: 0.75,
          px: 0.75,
          py: 0.25,
          borderRadius: 1,
          fontSize: "0.8rem",
          cursor: "default",
          "&:hover": { bgcolor: "action.hover" },
        }}
      >
        <Box sx={{ width: 12, height: 12, borderRadius: "3px", bgcolor: item.color, flexShrink: 0 }} />
        <span>{item.label}</span>
        {item.value !== undefined && (
          <Box component="span" sx={{ fontWeight: 600, ml: "auto", pl: 1 }}>
            {item.value}
          </Box>
        )}
      </Box>
    ))}
  </Box>
);

const LinePanelChart = ({
  panel,
  line,
  colors,
  timeFormat,
}: {
  panel: LinePanel;
  line: LineData;
  colors: string[];
  timeFormat: (date: Date) => string;
}) => {
  const locale = useLocale();
  const theme = useTheme();
  const [highlighted, setHighlighted] = useState<string | null>(null);
  const raw = formatter(panel.unit, locale);
  const format = panel.mirror ? (v: number | null) => (v == null ? raw(v) : raw(Math.abs(v))) : raw;
  const ids = line.curves.map((_, index) => `${panel.key}-${index}`);
  return (
    <>
      {line.curves.length > 1 && (
        <HoverLegend
          items={line.curves.map((curve, index) => ({ id: ids[index], label: curve.label, color: colors[index] }))}
          onHover={index => setHighlighted(index === null ? null : ids[index])}
        />
      )}
      <LineChart
        height={line.curves.length > 1 ? 290 : 320}
        margin={{ top: 8, right: 8, bottom: 0, left: 0 }}
        hideLegend
        highlightedItem={highlighted ? { seriesId: highlighted } : null}
        onHighlightChange={item => setHighlighted(item ? String(item.seriesId) : null)}
        xAxis={[{ data: line.times, scaleType: "time", valueFormatter: timeFormat }]}
        yAxis={[
          {
            valueFormatter: (v: number) => format(v),
            width: 72,
            ...(panel.unit === "count" && { tickMinStep: 1 }),
            ...yDomain(line.curves, panel),
          },
        ]}
        series={line.curves.map((curve, index) => ({
          id: ids[index],
          data: curve.data,
          label: curve.label,
          color: colors[index],
          area: true,
          showMark: false,
          highlightScope: { highlight: "series", fade: "global" },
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
    </>
  );
};

const PiePanelChart = ({ bars, colors }: { bars: { label: string; value: number }[]; colors: string[] }) => {
  const locale = useLocale();
  const translate = useTranslate();
  const count = formatter("count", locale);
  const [highlighted, setHighlighted] = useState<number | null>(null);
  const total = bars.reduce((sum, b) => sum + b.value, 0);
  const percent = (value: number) => `${Math.round((value / total) * 100)} %`;
  return (
    <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
      <Box sx={{ flex: 1, minWidth: 180 }}>
        <PieChart
          height={260}
          margin={0}
          hideLegend
          sx={{ "& .MuiPieChart-arcLabel": { fill: "#fff", fontWeight: 600 } }}
          highlightedItem={highlighted === null ? null : { seriesId: "parts", dataIndex: highlighted }}
          onHighlightChange={item => setHighlighted(item?.dataIndex ?? null)}
          series={[
            {
              id: "parts",
              data: bars.map((b, index) => ({ id: b.label, label: b.label, value: b.value, color: colors[index] })),
              innerRadius: 0,
              paddingAngle: 1,
              cornerRadius: 4,
              highlightScope: { highlight: "item", fade: "global" },
              arcLabel: item => percent(item.value),
              arcLabelMinAngle: 20,
              valueFormatter: item => `${count(item.value)} (${percent(item.value)})`,
            },
          ]}
        />
      </Box>
      <Box>
        <HoverLegend
          column
          items={bars.map((b, index) => ({ id: b.label, label: b.label, color: colors[index], value: count(b.value) }))}
          onHover={setHighlighted}
        />
        <Box
          sx={{
            display: "flex",
            justifyContent: "space-between",
            gap: 1,
            mt: 0.5,
            pt: 0.5,
            px: 0.75,
            borderTop: 1,
            borderColor: "divider",
            fontSize: "0.8rem",
            fontWeight: 600,
          }}
        >
          <span>{translate("watcha.dashboard.charts.total")}</span>
          <span>{count(total)}</span>
        </Box>
      </Box>
    </Box>
  );
};

type Loaded = {
  lines: Record<string, LineData>;
  bars: Record<string, { label: string; value: number }[]>;
  tiles: { users?: number; partners?: number; active?: number; push?: number };
};

const loadAll = async (
  prom: Prometheus,
  seconds: number,
  translate: (key: string, options?: { _: string }) => string
): Promise<Loaded> => {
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
          // une légende « watcha.… » est une clé de traduction, à défaut la valeur brute du label
          const legend = (metric: Record<string, string>) => {
            const text = query.legend?.(metric);
            if (!text) return translate(`watcha.dashboard.panels.${panel.key}`);
            return text.startsWith("watcha.") ? translate(text, { _: text.split(".").pop()! }) : text;
          };
          return series.map(s => ({
            label: query.label ? translate(query.label) : legend(s.metric),
            values: query.negate ? s.values.map(([t, v]): [number, string] => [t, String(-Number(v))]) : s.values,
          }));
        })
      );
      const series = results.flat();
      const shown = panel.hideZero ? series.filter(s => s.values.some(([, v]) => Number(v) !== 0)) : series;
      return [panel.key, toLineData(shown, others)] as const;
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
    <WatchaPage
      title="watcha.dashboard.title"
      state="ready"
      bare
      filters={
        <TextField
          select
          variant="filled"
          size="small"
          sx={{ minWidth: 220 }}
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
      }
    >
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
            return (
              <Grid key={panel.key} size={{ xs: 12, lg: 6 }}>
                <ChartCard title={translate(`watcha.dashboard.panels.${panel.key}`)} loading={loading}>
                  {line && line.times.length ? (
                    <LinePanelChart panel={panel} line={line} colors={colors} timeFormat={timeFormat} />
                  ) : (
                    <Typography color="text.secondary">{translate("watcha.dashboard.charts.no_data")}</Typography>
                  )}
                </ChartCard>
              </Grid>
            );
          })}

          {BAR_PANELS.map(panel => {
            const bars = data?.bars[panel.key] ?? [];
            return (
              <Grid key={panel.key} size={{ xs: 12, md: 4 }}>
                <ChartCard title={translate(`watcha.dashboard.panels.${panel.key}`)} loading={loading}>
                  {bars.some(b => b.value > 0) ? (
                    <PiePanelChart bars={bars} colors={colors} />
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
