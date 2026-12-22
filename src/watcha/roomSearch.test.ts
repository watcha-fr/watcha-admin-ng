import { describe, expect, it } from "vitest";

import { normalizeRoomSearch } from "./roomSearch";

describe("normalizeRoomSearch", () => {
  it("keeps names and full ids, without the surrounding spaces", () => {
    expect(normalizeRoomSearch("  Équipe projet ")).toBe("Équipe projet");
    expect(normalizeRoomSearch(" !pooyvksLATmvBGOzGN:watchatest.watcha.fr ")).toBe(
      "!pooyvksLATmvBGOzGN:watchatest.watcha.fr"
    );
    expect(normalizeRoomSearch("#entraide:watchatest.watcha.fr")).toBe("#entraide:watchatest.watcha.fr");
  });

  it("adds the missing « ! » to an id", () => {
    expect(normalizeRoomSearch("pooyvksLATmvBGOzGN:watchatest.watcha.fr")).toBe(
      "!pooyvksLATmvBGOzGN:watchatest.watcha.fr"
    );
    expect(normalizeRoomSearch("abc:example.org:8448")).toBe("!abc:example.org:8448");
  });

  it("drops an empty search", () => {
    expect(normalizeRoomSearch("   ")).toBeUndefined();
    expect(normalizeRoomSearch(undefined)).toBeUndefined();
  });
});
