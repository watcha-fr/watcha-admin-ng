// Watcha support (Zammad): each server reaches it through its own tenant, which signs in with the server's Keycloak.

export const SUPPORT_URL = "https://support.dev.watcha.fr";

// Tenants open on the Zammad tenant gate, by server base URL. A server absent here has no support entry.
export const SUPPORT_TENANTS: Record<string, string> = {
  "https://watchatest-core.watcha.fr": "watchatest",
};

export const supportUrl = (baseUrl?: string | null): string | undefined => {
  const tenant = baseUrl ? SUPPORT_TENANTS[baseUrl.replace(/\/+$/, "")] : undefined;
  return tenant ? `${SUPPORT_URL}/${tenant}/` : undefined;
};
