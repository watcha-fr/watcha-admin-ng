// Watcha support (Zammad): each server has one local customer account, shared by its admins, on a single portal.

export const SUPPORT_URL = "https://support.dev.watcha.fr";

// Servers with a support account, by base URL. A server absent here has no support entry.
export const SUPPORT_SERVERS = ["https://watchatest-core.watcha.fr"];

export const supportUrl = (baseUrl?: string | null): string | undefined =>
  baseUrl && SUPPORT_SERVERS.includes(baseUrl.replace(/\/+$/, "")) ? `${SUPPORT_URL}/#login` : undefined;

export const currentSupportUrl = () => supportUrl(localStorage.getItem("base_url"));
