// Watcha account rules: creation through the hub (Keycloak + Nextcloud + Synapse) and a PUT that sends only changes.

import { isEqual } from "lodash";
import { HttpError, RaRecord, UpdateParams } from "react-admin";

interface Threepid {
  medium: string;
  address: string;
}

// The Synapse descriptor this module wraps: only the parts it reuses.
interface UsersDescriptor {
  create: (data: RaRecord) => { endpoint: string; body?: Record<string, unknown>; method: "POST" | "PUT" };
  map: (json: never) => RaRecord;
  delete?: (params: never) => { endpoint: string; body?: Record<string, unknown>; method?: "DELETE" | "POST" | "PUT" };
}

const parseThreepids = (value: unknown): Threepid[] => {
  if (Array.isArray(value)) return value as Threepid[];
  if (typeof value !== "string" || value === "") return [];
  return value
    .split(",")
    .map(pair => pair.split(":").map(part => part.trim()))
    .filter(parts => parts.length === 2 && parts[1] !== "")
    .map(([medium, address]) => ({ medium: medium.toLowerCase(), address }));
};

type Fields = Record<string, unknown>;

export const emailOf = (data: Fields): string | undefined =>
  (data.email as string | undefined) || parseThreepids(data.threepids).find(tp => tp.medium === "email")?.address;

// The admin API reads the address from the threepids, from which Synapse creates the IdP account.
export const emailAsThreepid = (data: RaRecord): RaRecord => {
  const { email, send_email: _sendEmail, ...rest } = data;
  if (!email) return rest;
  const threepids = parseThreepids(rest.threepids);
  const listed = threepids.some(tp => tp.medium === "email" && tp.address === email);
  return { ...rest, threepids: listed ? threepids : [{ medium: "email", address: email }, ...threepids] };
};

export const watchaRegisterBody = (data: RaRecord) => ({
  email: emailOf(data),
  displayname: data.displayname,
  admin: data.admin,
  keycloak_username: data.keycloak_username,
  localpart_id: data.localpart_id,
  send_email: data.send_email !== false,
});

// Without an identifier the hub creates the account and the IdP mints the id; with one, it is a pre-provisioning PUT.
export const withWatchaUsers = <T extends UsersDescriptor>(base: T) => ({
  ...base,
  create: (data: RaRecord) => {
    if (data.id) return base.create(emailAsThreepid(data));
    return { endpoint: "/_matrix/client/r0/watcha_register", body: watchaRegisterBody(data), method: "POST" as const };
  },
  // watcha_register answers {user_id}; every other users answer is a Synapse user object, which has a name.
  map: (json: { user_id?: string; name?: string }) =>
    json.name === undefined && json.user_id ? { id: json.user_id } : base.map(json as never),
});

// Import "keycloak" mode: the file's identifier becomes the Keycloak username and the hub mints the Synapse id.
export const forIdentityProvider = (record: object): Fields => {
  const { id, localpart, ...rest } = record as Fields;
  return { ...rest, email: emailOf(record as Fields), keycloak_username: id, localpart_id: localpart || id };
};

// react-admin sends the whole record; Synapse rejects deactivated+locked together and rewrites threepids/external_ids.
const UNCHANGED_FIELDS_TO_DROP = ["deactivated", "threepids", "external_ids"];

export const dropUnchangedUserFields = (params: UpdateParams) => {
  for (const field of UNCHANGED_FIELDS_TO_DROP) {
    if (field in params.data && isEqual(params.data[field], params.previousData?.[field])) delete params.data[field];
  }
  return params;
};

// Synapse puts its reason in `error`; known cases get a readable translation key.
export const userCreateErrorMessage = (error: unknown): string => {
  const body = error instanceof HttpError ? (error.body as { errcode?: string } | undefined) : undefined;
  if (body?.errcode === "M_USER_IN_USE") return "watcha.users.errors.already_exists";
  return error instanceof Error ? error.message : String(error);
};
