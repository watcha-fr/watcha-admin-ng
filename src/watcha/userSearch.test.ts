import { normalizeUserSearch } from "./userSearch";

describe("normalizeUserSearch", () => {
  it("keeps the local part of a full or partial user ID", () => {
    expect(normalizeUserSearch("@1d0a7a62-8521:watchatest.watcha.fr")).toBe("1d0a7a62-8521");
    expect(normalizeUserSearch(" @1d0a7a62 ")).toBe("1d0a7a62");
    expect(normalizeUserSearch("@abc:")).toBe("abc");
  });

  it("leaves names, partial IDs and e-mail addresses alone", () => {
    expect(normalizeUserSearch("8521-46f0")).toBe("8521-46f0");
    expect(normalizeUserSearch("Jean Dupont")).toBe("Jean Dupont");
    expect(normalizeUserSearch("someone@example.org")).toBe("someone@example.org");
  });

  it("drops empty searches", () => {
    expect(normalizeUserSearch("")).toBeUndefined();
    expect(normalizeUserSearch("   ")).toBeUndefined();
    expect(normalizeUserSearch("@")).toBeUndefined();
    expect(normalizeUserSearch(undefined)).toBeUndefined();
  });
});
