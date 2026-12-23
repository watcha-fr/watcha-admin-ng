import { describe, expect, it } from "vitest";

import { type AuditEntry, compareEntries, entriesOf, latestPerUser, type SortField } from "./AccountHistoryPage";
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

  it("sorts on any column and keeps blank values last", () => {
    const entries = [
      { user_id: "@b:x", display_name: "Émile", timestamp: 1, action: "CREATE" },
      { user_id: "@a:x", display_name: "", timestamp: 2, action: "DELETE" },
      { user_id: "@c:x", display_name: "denis", timestamp: 3, action: "CREATE" },
    ];
    const textOf = (entry: AuditEntry, field: SortField) =>
      field === "display_name" ? (entry.display_name ?? "") : entry.user_id;
    const names = (ascending: boolean) =>
      [...entries].sort(compareEntries({ field: "display_name", ascending }, textOf)).map(e => e.user_id);
    expect(names(true)).toEqual(["@c:x", "@b:x", "@a:x"]);
    expect(names(false)).toEqual(["@b:x", "@c:x", "@a:x"]);
    const byDate = [...entries].sort(compareEntries({ field: "timestamp", ascending: false }, textOf));
    expect(byDate.map(e => e.user_id)).toEqual(["@c:x", "@a:x", "@b:x"]);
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
