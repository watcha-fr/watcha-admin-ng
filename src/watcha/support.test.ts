import { supportUrl } from "./support";

describe("supportUrl", () => {
  it("leads to the sign-in page of the portal for a server with a support account", () => {
    expect(supportUrl("https://watchatest-core.watcha.fr")).toBe("https://support.dev.watcha.fr/#login");
    expect(supportUrl("https://watchatest-core.watcha.fr/")).toBe("https://support.dev.watcha.fr/#login");
  });

  it("has nothing for a server without a support account", () => {
    expect(supportUrl("https://other-core.example.org")).toBeUndefined();
    expect(supportUrl(null)).toBeUndefined();
  });
});
