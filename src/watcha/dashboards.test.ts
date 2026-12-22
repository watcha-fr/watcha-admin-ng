import { toLineData, yDomain } from "./DashboardChartsPage";
import { grafanaRelay, lastValue, rateWindow, stepFor } from "./prometheus";

describe("Grafana addresses", () => {
  it("relays an instance's Grafana through the console", () => {
    expect(grafanaRelay("https://watchatest-core.watcha.fr/")).toBe("/grafana/watchatest-dashboard.watcha.fr");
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

describe("yDomain", () => {
  const curve = (...data: (number | null)[]) => ({ label: "c", data });
  it("starts at zero with 20 % headroom", () => {
    expect(yDomain([curve(1, 5, null, 2)], {})).toEqual({ min: 0, max: 6 });
  });
  it("puts a flat curve in the middle", () => {
    expect(yDomain([curve(169, 169)], {})).toEqual({ min: 0, max: 338 });
  });
  it("keeps a minimal top, widened past it", () => {
    expect(yDomain([curve(0.2)], { max: 1.5 })).toEqual({ min: 0, max: 1.5 });
    expect(yDomain([curve(2)], { max: 1.5 }).max).toBeCloseTo(2.2);
  });
  it("is symmetric when mirrored", () => {
    expect(yDomain([curve(10), curve(-20)], { mirror: true })).toEqual({ min: -24, max: 24 });
  });
  it("has a range without data", () => {
    expect(yDomain([curve(null, 0)], {})).toEqual({ min: 0, max: 1 });
  });
});
