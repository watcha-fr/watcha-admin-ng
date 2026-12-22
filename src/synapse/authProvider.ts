import { AuthProvider, HttpError, Options } from "react-admin";

import storage from "../storage";
import { buildUrl, clearStoredAuth, fetchJson, fetchJsonWithAuth, normalizeBaseUrl, splitMxid } from "./synapse";
import { withProfile } from "../watcha/identity"; // watcha+

/** Credentials accepted by the react-admin login form and SSO callback flow. */
interface LoginParams {
  base_url: string;
  loginToken?: string | null;
  password?: string | null;
  username?: string | null;
}

/** Use token presence as the single source of truth for auth state inside the admin shell. */
const hasAccessToken = (): boolean => typeof storage.getItem("access_token") === "string";

/** Build the lightweight identity object react-admin expects from locally cached login data. */
const getStoredIdentity = () => {
  if (!hasAccessToken()) return null;

  const userId = storage.getItem("user_id");
  if (!userId) return null;

  return {
    id: userId,
    fullName: splitMxid(userId)?.name ?? userId,
  };
};

/** Build the login request body for a given device_id and credential set. */
const buildLoginBody = (
  deviceId: string | null,
  loginToken: string | null | undefined,
  username: string | null | undefined,
  password: string | null | undefined
): string =>
  JSON.stringify(
    Object.assign(
      {
        device_id: deviceId,
        initial_device_display_name: "Synapse Admin",
      },
      loginToken
        ? {
            type: "m.login.token",
            token: loginToken,
          }
        : {
            type: "m.login.password",
            user: username,
            password: password,
            identifier: {
              type: "m.id.user",
              user: username,
            },
          }
    )
  );

// watcha+
/** Revoke the session server side when possible, and always forget it locally. */
const endSession = async () => {
  const access_token = storage.getItem("access_token");
  const baseUrl = storage.getItem("base_url");

  if (typeof access_token === "string" && baseUrl) {
    try {
      await fetchJsonWithAuth(buildUrl(baseUrl, "/_matrix/client/r0/logout"), { method: "POST" });
    } finally {
      clearStoredAuth();
    }
    return;
  }

  clearStoredAuth();
};

/**
 * Any account gets a token, but Synapse then refuses it every admin call: say so at once rather than
 * sending the person back to the login page without a word. Synapse stays the actual guard.
 */
const ensureServerAdmin = async (baseUrl: string, userId: string) => {
  try {
    await fetchJsonWithAuth(buildUrl(baseUrl, `/_synapse/admin/v1/users/${encodeURIComponent(userId)}/admin`));
  } catch (error) {
    if (error instanceof HttpError && error.status === 403) {
      await endSession().catch(() => undefined);
      throw new Error("watcha.auth.not_admin");
    }
  }
};
// +watcha

/** React-admin auth provider backed by Synapse password login and token-based SSO callbacks. */
const authProvider: AuthProvider = {
  /** Exchange credentials for an access token and persist the resulting session locally. */
  login: async ({ base_url, username, password, loginToken }: LoginParams) => {
    // use the base_url from login instead of the well_known entry from the
    // server, since the admin might want to access the admin API via some
    // private address
    const normalizedBaseUrl = normalizeBaseUrl(base_url);
    storage.setItem("base_url", normalizedBaseUrl);

    const loginUrl = buildUrl(normalizedBaseUrl, "/_matrix/client/r0/login");
    const storedDeviceId = storage.getItem("device_id");

    let json: Record<string, string>;

    // When a stored device_id exists, the server may reject the login if the
    // device was externally revoked (e.g. via Element "Remove Device").  In
    // that case, retry without the stale device_id so the server assigns a
    // fresh one.  See https://github.com/Awesome-Technologies/synapse-admin/issues/757
    if (storedDeviceId) {
      try {
        ({ json } = await fetchJson(loginUrl, {
          method: "POST",
          body: buildLoginBody(storedDeviceId, loginToken, username, password),
        }));
      } catch {
        storage.removeItem("device_id");
        ({ json } = await fetchJson(loginUrl, {
          method: "POST",
          body: buildLoginBody(null, loginToken, username, password),
        }));
      }
    } else {
      ({ json } = await fetchJson(loginUrl, {
        method: "POST",
        body: buildLoginBody(null, loginToken, username, password),
      }));
    }

    storage.setItem("home_server", json.home_server);
    storage.setItem("user_id", json.user_id);
    storage.setItem("access_token", json.access_token);
    storage.setItem("device_id", json.device_id);

    await ensureServerAdmin(normalizedBaseUrl, json.user_id); // watcha+
  },
  /** Revoke the server session when possible and always clear local auth state afterwards. */
  logout: endSession, // watcha! partagé avec le refus des non-administrateurs
  /** Treat 401/403 responses as an expired or invalid session. */
  checkError: ({ status }: { status: number }) =>
    status === 401 || status === 403 ? Promise.reject() : Promise.resolve(),
  /** Guard protected routes by checking whether a session token is cached locally. */
  checkAuth: async () => (hasAccessToken() ? Promise.resolve() : Promise.reject()),
  /** Synapse Admin currently does not model separate permission payloads. */
  getPermissions: () => Promise.resolve(),
  /** Expose the cached user ID so react-admin can render identity-aware UI. */
  getIdentity: () => {
    const identity = getStoredIdentity();
    return identity ? withProfile(identity) : Promise.reject(); // watcha! nom d'affichage et avatar du profil
  },
  /** Keep access checks aligned with the current all-or-nothing authenticated admin model. */
  canAccess: async () => hasAccessToken(),
};

export default authProvider;
