import { documentTitle } from "./Layout";

describe("documentTitle", () => {
  it("adds the page name after Watcha", () => {
    expect(documentTitle("Salons")).toBe("Watcha | Salons");
    expect(documentTitle('  Utilisateur "Alice" ')).toBe('Watcha | Utilisateur "Alice"');
  });

  it("keeps Watcha alone without a page name", () => {
    expect(documentTitle("")).toBe("Watcha");
    expect(documentTitle(null)).toBe("Watcha");
    expect(documentTitle("Watcha")).toBe("Watcha");
  });
});
