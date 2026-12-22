// Turns what a person types in the login form (often the Element address) into the Synapse base URL.

export const trimBaseUrl = (url: string) => url.trim().replace(/\/+$/, "");

const getOk = async (url: string, fetcher: typeof fetch) => {
  try {
    const response = await fetcher(url);
    return response.ok ? response : undefined;
  } catch {
    return undefined;
  }
};

// The address itself if it answers as a Matrix server, else the server its .well-known names.
export const resolveHomeserver = async (url: string, fetcher: typeof fetch = fetch): Promise<string> => {
  const base = trimBaseUrl(url);
  if (await getOk(`${base}/_matrix/client/versions`, fetcher)) return base;
  let origin: string;
  try {
    origin = new URL(base).origin;
  } catch {
    return base;
  }
  const wellKnown = await getOk(`${origin}/.well-known/matrix/client`, fetcher);
  if (!wellKnown) return base;
  try {
    const homeserver = ((await wellKnown.json()) as { "m.homeserver"?: { base_url?: unknown } })["m.homeserver"]
      ?.base_url;
    return typeof homeserver === "string" ? trimBaseUrl(homeserver) : base;
  } catch {
    return base;
  }
};
