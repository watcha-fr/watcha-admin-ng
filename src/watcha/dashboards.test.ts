import { toLineData } from "./DashboardChartsPage";
import { kioskUrl } from "./DashboardKioskPage";
import { grafanaRelay, lastValue, rateWindow, stepFor } from "./prometheus";

describe("Grafana addresses", () => {
  it("relays an instance's Grafana through the console", () => {
    expect(grafanaRelay("https://watchatest-core.watcha.fr/")).toBe("/grafana/watchatest-dashboard.watcha.fr");
  });

  it("opens the whole dashboard in kiosk mode, naming shared instances", () => {
    expect(kioskUrl("https://watchatest-core.watcha.fr", "now-7d", "dark")).toBe(
      "https://watchatest-dashboard.watcha.fr/d/299792458/metriques-personnalisees-synapse?kiosk&_dash.hideTimePicker&_dash.hideVariables&_dash.hideLinks&orgId=1&from=now-7d&to=now&theme=dark"
    );
    expect(kioskUrl("https://discuter-core.territoirenumeriqueouvert.org", "now-1h", "light")).toContain(
      "var-instance=discuter-sitiv"
    );
  });
});

describe("Prometheus helpers", () => {
  it("keeps about 120 points, never under the scrape interval", () => {
    expect(stepFor(3600)).toBe(30);
    expect(stepFor(86400)).toBe(720);
    expect(rateWindow(30)).toBe("120s");
    expect(rateWindow(720)).toBe("1440s");
  });

  it("reads the last value of a sample", () => {
    expect(lastValue([{ metric: {}, value: [1, "42"] }])).toBe(42);
    expect(lastValue([])).toBeUndefined();
  });
});

describe("toLineData", () => {
  it("aligns series on the union of their timestamps", () => {
    const data = toLineData(
      [
        {
          label: "a",
          values: [
            [10, "1"],
            [20, "2"],
          ],
        },
        {
          label: "b",
          values: [
            [20, "5"],
            [30, "6"],
          ],
        },
      ],
      "Others"
    );
    expect(data.times.map(t => t.getTime())).toEqual([10000, 20000, 30000]);
    expect(data.curves).toEqual([
      { label: "a", data: [1, 2, null] },
      { label: "b", data: [null, 5, 6] },
    ]);
  });

  it("folds the smallest series into Others past eight", () => {
    const series = Array.from({ length: 10 }, (_, i) => ({
      label: `s${i}`,
      values: [[1, String(i)]] as [number, string][],
    }));
    const data = toLineData(series, "Others");
    expect(data.curves).toHaveLength(8);
    expect(data.curves[0].label).toBe("s9");
    expect(data.curves[7]).toEqual({ label: "Others", data: [0 + 1 + 2] });
  });
});
