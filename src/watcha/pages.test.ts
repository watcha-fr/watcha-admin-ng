import { describe, expect, it } from "vitest";

import { entriesOf, latestPerUser } from "./AccountHistoryPage";
import { panelUrl } from "./DashboardPage";
import { blockedOf, normalizeExtension } from "./ExtensionsPage";
import { presetOf } from "./RetentionPage";

const DAY_MS = 24 * 60 * 60 * 1000;

describe("watcha retention", () => {
  it("maps a lifetime to its preset, or to custom", () => {
    expect(presetOf(null)).toBe("unlimited");
    expect(presetOf(90 * DAY_MS)).toBe("3_months");
    expect(presetOf(365 * DAY_MS)).toBe("1_year");
    expect(presetOf(12 * DAY_MS)).toBe("custom");
  });
});

describe("watcha blocked extensions", () => {
  it("reads both answer shapes of the servlet", () => {
    expect(blockedOf(["EXE", "sh"])).toEqual(["exe", "sh"]);
    expect(blockedOf({ blocked_extensions: ["bat"] })).toEqual(["bat"]);
    expect(blockedOf({})).toEqual([]);
  });

  it("normalizes a typed extension", () => {
    expect(normalizeExtension("  .MSI ")).toBe("msi");
    expect(normalizeExtension("..")).toBe("");
  });
});

describe("watcha account history", () => {
  it("finds the log list in an object answer", () => {
    expect(entriesOf({ total: 1, logs: [{ user_id: "@a:x" }] })).toEqual([{ user_id: "@a:x" }]);
    expect(entriesOf(null)).toEqual([]);
  });

  it("keeps the latest entry of each user", () => {
    const rows = latestPerUser([
      { user_id: "@a:x", timestamp: 1, action: "CREATE" },
      { user_id: "@a:x", timestamp: 3, action: "DEACTIVATE" },
      { user_id: "@b:x", timestamp: 2, action: "CREATE" },
    ]);
    expect(rows).toHaveLength(2);
    expect(rows.find(r => r.user_id === "@a:x")?.action).toBe("DEACTIVATE");
  });

  it("compares the ISO dates the servlet sends", () => {
    const rows = latestPerUser([
      { user_id: "@a:x", timestamp: "2026-07-29T12:09:25+00:00", action: "DEACTIVATE" },
      { user_id: "@a:x", timestamp: "2026-09-23T12:12:41+00:00", action: "REACTIVATE" },
      { user_id: "@a:x", timestamp: "2026-07-03T09:46:23+00:00", action: "CREATE" },
    ]);
    expect(rows[0].action).toBe("REACTIVATE");
  });
});

describe("watcha dashboard", () => {
  it("points to the instance's Grafana", () => {
    const url = panelUrl("https://watchatest-core.watcha.fr/", 101, "now-7d");
    expect(url).toBe(
      "https://watchatest-dashboard.watcha.fr/d-solo/299792458/metriques-personnalisees-synapse?orgId=1&panelId=101&from=now-7d&to=now"
    );
  });

  it("names the instance on a shared Grafana", () => {
    expect(panelUrl("https://discuter-core.territoirenumeriqueouvert.org", 105, "now-1h")).toContain(
      "var-instance=discuter-sitiv"
    );
  });
});
