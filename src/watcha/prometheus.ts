// Reads an instance's Prometheus through its anonymous Grafana, relayed by the console's own nginx (/grafana/<host>/).

// Instances whose Grafana serves several servers: queries must name their instance.
export const GRAFANA_INSTANCES: Record<string, string> = {
  "https://discuter-mdl-core.territoirenumeriqueouvert.org": "discuter-mdl",
  "https://discuter-core.territoirenumeriqueouvert.org": "discuter-sitiv",
  "https://discuter-vdl-core.territoirenumeriqueouvert.org": "discuter-vdl",
};

export const grafanaUrl = (baseUrl: string) => baseUrl.replace(/\/+$/, "").replace("-core", "-dashboard");

export const grafanaRelay = (baseUrl: string) => `/grafana/${new URL(grafanaUrl(baseUrl)).host}`;

export type Series = { metric: Record<string, string>; values: [number, string][] };
export type Sample = { metric: Record<string, string>; value: [number, string] };

export type Prometheus = {
  instance: string;
  range: (expr: string, start: number, end: number, step: number) => Promise<Series[]>;
  instant: (expr: string) => Promise<Sample[]>;
};

const getJson = async <T>(url: string): Promise<T> => {
  const response = await fetch(url, { credentials: "omit" });
  if (!response.ok) throw new Error(`${response.status} ${url}`);
  return (await response.json()) as T;
};

type PromAnswer<T> = { status: string; data: T; error?: string };

export const connectPrometheus = async (baseUrl: string): Promise<Prometheus> => {
  const relay = grafanaRelay(baseUrl);
  const settings = await getJson<{ datasources: Record<string, { type: string; uid: string }> }>(
    `${relay}/api/frontend/settings`
  );
  const datasource = Object.values(settings.datasources).find(ds => ds.type === "prometheus");
  if (!datasource) throw new Error("no Prometheus datasource");
  const api = `${relay}/api/datasources/proxy/uid/${datasource.uid}/api/v1`;

  const call = async <T>(path: string, params: Record<string, string>) => {
    const answer = await getJson<PromAnswer<T>>(`${api}/${path}?${new URLSearchParams(params)}`);
    if (answer.status !== "success") throw new Error(answer.error ?? "Prometheus error");
    return answer.data;
  };

  const base = baseUrl.replace(/\/+$/, "");
  const instance =
    GRAFANA_INSTANCES[base] ??
    (
      await call<string[]>("label/instance/values", { "match[]": "synapse_util_metrics_block_ru_utime_seconds_total" })
    )[0] ??
    "";

  return {
    instance,
    range: async (expr, start, end, step) =>
      (
        await call<{ result: Series[] }>("query_range", {
          query: expr,
          start: String(start),
          end: String(end),
          step: String(step),
        })
      ).result,
    instant: async expr => (await call<{ result: Sample[] }>("query", { query: expr })).result,
  };
};

// About 120 points per curve, never under Prometheus' 30 s scrape.
export const stepFor = (seconds: number) => Math.max(30, Math.round(seconds / 120));

// rate() needs a window of several scrapes.
export const rateWindow = (step: number) => `${Math.max(120, step * 2)}s`;

export const lastValue = (samples: Sample[], match?: (metric: Record<string, string>) => boolean) => {
  const sample = match ? samples.find(s => match(s.metric)) : samples[0];
  return sample ? Number(sample.value[1]) : undefined;
};
