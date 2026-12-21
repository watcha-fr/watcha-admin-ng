import { UserIdentity } from "react-admin";

import storage from "../storage";
import { buildUrl, fetchJsonFromStoredBaseUrl, requireStoredBaseUrl } from "../synapse/synapse";

// Synapse serves media only to authenticated requests: fetch the thumbnail with the token, show it as a blob URL.
const blobUrls = new Map<string, Promise<string | undefined>>();

export const authenticatedThumbnail = (mxcUrl: string, size = 96): Promise<string | undefined> => {
  const match = /^mxc:\/\/([^/]+)\/([\w-]+)/.exec(mxcUrl);
  if (!match) return Promise.resolve(undefined);
  const key = `${mxcUrl}@${size}`;
  if (!blobUrls.has(key)) {
    const url = buildUrl(
      requireStoredBaseUrl(),
      `/_matrix/client/v1/media/thumbnail/${match[1]}/${match[2]}?width=${size}&height=${size}&method=crop`
    );
    const request = fetch(url, { headers: { Authorization: `Bearer ${storage.getItem("access_token") ?? ""}` } })
      .then(response => (response.ok ? response.blob() : undefined))
      .then(blob => (blob ? URL.createObjectURL(blob) : undefined))
      .catch(() => undefined);
    blobUrls.set(key, request);
  }
  return blobUrls.get(key) as Promise<string | undefined>;
};

// The top bar shows the profile's display name and avatar instead of the account's localpart.
export const withProfile = async (identity: UserIdentity): Promise<UserIdentity> => {
  try {
    const { json } = await fetchJsonFromStoredBaseUrl(
      `/_matrix/client/v3/profile/${encodeURIComponent(String(identity.id))}`
    );
    const profile = json as { displayname?: string; avatar_url?: string };
    const avatar = profile.avatar_url ? await authenticatedThumbnail(profile.avatar_url) : undefined;
    return { ...identity, fullName: profile.displayname || identity.fullName, avatar };
  } catch {
    return identity;
  }
};
