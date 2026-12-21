import { render } from "@testing-library/react";
import polyglotI18nProvider from "ra-i18n-polyglot";
import { AdminContext } from "react-admin";
import { afterEach, describe, expect, it } from "vitest";

import { LoginButtons } from "./LoginButtons";
import { ProbeState, ServerCapabilities } from "./types";
import englishMessages from "../../i18n/en";

const i18nProvider = polyglotI18nProvider(() => englishMessages, "en", [{ locale: "en", name: "English" }]);

const caps = (over: Partial<ServerCapabilities> = {}): ServerCapabilities => ({
  password: true,
  sso: true,
  oidc: false,
  oidcIssuer: null,
  suppressPassword: false,
  serverVersion: "1.153.0",
  matrixVersions: ["v1.11"],
  authMetadata: null,
  ssoBaseUrl: "https://matrix.example.com",
  ...over,
});

const ready = (over: Partial<ServerCapabilities> = {}): ProbeState => ({
  tag: "ready",
  url: "https://matrix.example.com",
  caps: caps(over),
});

const renderAt = (search: string, probeState: ProbeState, loading = false) => {
  window.history.pushState({}, "", `/${search}`);
  return render(
    <AdminContext i18nProvider={i18nProvider}>
      <LoginButtons probeState={probeState} loginMethod="credentials" loading={loading} />
    </AdminContext>
  );
};

afterEach(() => {
  window.history.pushState({}, "", "/");
});

describe("LoginButtons, redirection SSO automatique (watcha)", () => {
  it("part au SSO quand Element impose le serveur par homeserver_url", () => {
    renderAt("?homeserver_url=https://matrix.example.com", ready());
    expect(localStorage.getItem("sso_base_url")).toBe("https://matrix.example.com");
  });

  it("part au SSO quand le serveur est imposé par server", () => {
    renderAt("?server=https://matrix.example.com", ready());
    expect(localStorage.getItem("sso_base_url")).toBe("https://matrix.example.com");
  });

  it("reste sur la page sans serveur imposé", () => {
    renderAt("", ready());
    expect(localStorage.getItem("sso_base_url")).toBeNull();
  });

  it("reste sur la page avec no_auto_redirect=1", () => {
    renderAt("?homeserver_url=https://matrix.example.com&no_auto_redirect=1", ready());
    expect(localStorage.getItem("sso_base_url")).toBeNull();
  });

  it("reste sur la page au retour du SSO", () => {
    renderAt("?server=https://matrix.example.com&loginToken=abc", ready());
    expect(localStorage.getItem("sso_base_url")).toBeNull();
  });

  it("reste sur la page si le serveur n'offre pas le SSO", () => {
    renderAt("?server=https://matrix.example.com", ready({ sso: false, ssoBaseUrl: "" }));
    expect(localStorage.getItem("sso_base_url")).toBeNull();
  });

  it("attend la fin de la sonde du serveur", () => {
    renderAt("?server=https://matrix.example.com", { tag: "resolving", url: "https://matrix.example.com" });
    expect(localStorage.getItem("sso_base_url")).toBeNull();
  });
});
