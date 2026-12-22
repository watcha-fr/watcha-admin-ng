// Export CSV des comptes : e-mail, domaine et salons de chaque personne, en plus des colonnes de la liste.

import { RaRecord } from "react-admin";

import { watchaGet } from "./api";

type WatchaListedUser = { user_id: string; email_address?: string | null };
type RoomPage = {
  rooms: { room_id: string; name?: string | null; canonical_alias?: string | null }[];
  next_batch?: number;
};
type UserDetails = { threepids?: { medium: string; address: string }[] };

export type ExportRow = {
  id: string;
  displayname: string;
  email: string;
  domain: string;
  partner: boolean;
  admin: boolean;
  locked: boolean;
  deactivated: boolean;
  creation: string;
  lastSeen: string;
  rooms: string[];
};

export const CSV_HEADERS = [
  "Identifiant",
  "Nom d'affichage",
  "Adresse e-mail",
  "Domaine",
  "Partenaire",
  "Administrateur du serveur",
  "Désactivé",
  "Supprimé",
  "Date de création",
  "Dernière connexion",
  "Nombre de salons",
  "Salons",
];

export const csvCell = (value: string) => (/[";\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value);

export const emailDomain = (email: string) => email.split("@")[1]?.toLowerCase() ?? "";

export const formatDate = (ms?: number | null) => {
  if (!ms) return "";
  const d = new Date(ms);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
};

const yesNo = (value: boolean) => (value ? "oui" : "non");

export const buildUserCsv = (rows: ExportRow[]) =>
  [
    CSV_HEADERS,
    ...rows.map(r => [
      r.id,
      r.displayname,
      r.email,
      r.domain,
      yesNo(r.partner),
      yesNo(r.admin),
      yesNo(r.locked),
      yesNo(r.deactivated),
      r.creation,
      r.lastSeen,
      String(r.rooms.length),
      r.rooms.join(" | "),
    ]),
  ]
    .map(line => line.map(csvCell).join(";"))
    .join("\r\n");

export const mapLimit = async <T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> => {
  const results = new Array<R>(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const i = next++;
      results[i] = await fn(items[i]);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
};

const fetchEmails = async (records: RaRecord[]): Promise<Map<string, string>> => {
  const emails = new Map<string, string>();
  try {
    const listed = await watchaGet<WatchaListedUser[]>("/_matrix/client/r0/watcha_user_list");
    listed.forEach(u => u.email_address && emails.set(u.user_id, u.email_address));
    return emails;
  } catch {
    // Synapse 1.153 sans correctif : watcha_user_list en 500, on lit la fiche de chacun.
    await mapLimit(records, 6, async r => {
      try {
        const details = await watchaGet<UserDetails>(`/_synapse/admin/v2/users/${encodeURIComponent(String(r.id))}`);
        const email = details.threepids?.find(t => t.medium === "email")?.address;
        if (email) emails.set(String(r.id), email);
      } catch {
        // compte illisible : exporté sans e-mail
      }
    });
    return emails;
  }
};

const fetchRoomNames = async (): Promise<Map<string, string>> => {
  const names = new Map<string, string>();
  let from: number | undefined = 0;
  while (from !== undefined) {
    const page: RoomPage = await watchaGet<RoomPage>(`/_synapse/admin/v1/rooms?limit=500&from=${from}`);
    page.rooms.forEach(room => names.set(room.room_id, room.name || room.canonical_alias || room.room_id));
    from = page.next_batch;
  }
  return names;
};

const fetchJoinedRooms = (records: RaRecord[]) =>
  mapLimit(records, 6, async r => {
    try {
      const res = await watchaGet<{ joined_rooms: string[] }>(
        `/_synapse/admin/v1/users/${encodeURIComponent(String(r.id))}/joined_rooms`
      );
      return res.joined_rooms;
    } catch {
      return [];
    }
  });

const download = (csv: string, filename: string) => {
  const blob = new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
};

export const watchaUserExporter = async (records: RaRecord[]) => {
  const [emails, roomNames, joined] = await Promise.all([
    fetchEmails(records),
    fetchRoomNames().catch(() => new Map<string, string>()),
    fetchJoinedRooms(records),
  ]);
  const rows: ExportRow[] = records.map((r, i) => {
    const email = emails.get(String(r.id)) ?? "";
    return {
      id: String(r.id),
      displayname: r.displayname ?? "",
      email,
      domain: emailDomain(email),
      partner: !!r.is_partner,
      admin: !!r.admin,
      locked: !!r.locked,
      deactivated: !!r.deactivated,
      creation: formatDate(r.creation_ts_ms),
      lastSeen: formatDate(r.last_seen_ts),
      rooms: joined[i].map(id => roomNames.get(id) ?? id).sort((a, b) => a.localeCompare(b, "fr")),
    };
  });
  download(buildUserCsv(rows), `comptes-${new Date().toISOString().slice(0, 10)}.csv`);
};
