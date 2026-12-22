import { describe, expect, it } from "vitest";

import { CSV_HEADERS, buildUserCsv, csvCell, emailDomain, mapLimit } from "./userExport";

describe("userExport", () => {
  it("quotes cells holding a separator, a quote or a line break", () => {
    expect(csvCell("Salon A")).toBe("Salon A");
    expect(csvCell("a;b")).toBe('"a;b"');
    expect(csvCell('dit "oui"')).toBe('"dit ""oui"""');
    expect(csvCell("a\nb")).toBe('"a\nb"');
  });

  it("takes the domain of an address, in lower case", () => {
    expect(emailDomain("Jean@Mairie-Exemple.FR")).toBe("mairie-exemple.fr");
    expect(emailDomain("")).toBe("");
  });

  it("writes one line per account after the headers", () => {
    const csv = buildUserCsv([
      {
        id: "@a:example.org",
        displayname: "Alice",
        email: "alice@example.org",
        domain: "example.org",
        partner: true,
        admin: false,
        locked: false,
        deactivated: false,
        creation: "2026-01-02 03:04",
        lastSeen: "",
        rooms: ["Équipe", "Projet; phase 2"],
      },
    ]);
    const [head, line] = csv.split("\r\n");
    expect(head.split(";")).toEqual(CSV_HEADERS);
    expect(line).toBe(
      '@a:example.org;Alice;alice@example.org;example.org;oui;non;non;non;2026-01-02 03:04;;2;"Équipe | Projet; phase 2"'
    );
  });

  it("keeps the order and never runs more than the limit at once", async () => {
    let running = 0;
    let peak = 0;
    const out = await mapLimit([1, 2, 3, 4, 5, 6, 7], 3, async n => {
      running++;
      peak = Math.max(peak, running);
      await new Promise(r => setTimeout(r, 5));
      running--;
      return n * 10;
    });
    expect(out).toEqual([10, 20, 30, 40, 50, 60, 70]);
    expect(peak).toBe(3);
  });
});
