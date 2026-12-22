import { supportUrl } from "./support";

describe("supportUrl", () => {
  it("leads to the server's tenant", () => {
    expect(supportUrl("https://watchatest-core.watcha.fr")).toBe("https://support.dev.watcha.fr/watchatest/");
    expect(supportUrl("https://watchatest-core.watcha.fr/")).toBe("https://support.dev.watcha.fr/watchatest/");
  });

  it("has nothing for a server without a tenant", () => {
    expect(supportUrl("https://other-core.example.org")).toBeUndefined();
    expect(supportUrl(null)).toBeUndefined();
  });
});
