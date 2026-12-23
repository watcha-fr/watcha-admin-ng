// Support tickets of the server, relayed by Synapse with the Zammad customer account of the instance.

import { fetchJsonFromStoredBaseUrl } from "../synapse/synapse";

export const TICKETS_PATH = "/_synapse/admin/v1/watcha_support_tickets";

export interface Ticket {
  id: number;
  number: string;
  title: string;
  state: string;
  created_at: string;
  updated_at: string;
  last_contact_agent_at: string | null;
  article_count: number | null;
}

export interface Article {
  id: number;
  sender: string;
  from: string | null;
  body: string;
  content_type: string;
  created_at: string;
  attachments: Attachment[];
}

export interface Attachment {
  id: number;
  filename: string;
  size: string;
  mime_type: string;
}

// A file to send, read in the browser: base64 data without the "data:" prefix.
export interface FileUpload {
  filename: string;
  mime_type: string;
  data: string;
  size: number;
}

export const ACCEPTED_TYPES = ["image/png", "image/jpeg", "image/gif", "image/webp", "application/pdf", "text/plain"];
export const MAX_FILES = 5;
export const MAX_FILE_SIZE = 10 * 1024 * 1024;
export const MAX_FILES_SIZE = 20 * 1024 * 1024;

// Why these files cannot be added to those already chosen, as a translation key; undefined when they can.
export const filesProblem = (chosen: { size: number }[], added: { size: number; type: string }[]) => {
  if (added.some(f => !ACCEPTED_TYPES.includes(f.type))) return "watcha.tickets.files.type";
  if (chosen.length + added.length > MAX_FILES) return "watcha.tickets.files.count";
  if (added.some(f => f.size > MAX_FILE_SIZE)) return "watcha.tickets.files.size";
  if ([...chosen, ...added].reduce((total, f) => total + f.size, 0) > MAX_FILES_SIZE)
    return "watcha.tickets.files.total";
  return undefined;
};

export const readFile = (file: File, name?: string) =>
  new Promise<FileUpload>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () =>
      resolve({
        filename: name ?? file.name,
        mime_type: file.type,
        data: String(reader.result).replace(/^data:[^,]*,/, ""),
        size: file.size,
      });
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });

const toSend = (files: FileUpload[]) => files.map(({ filename, mime_type, data }) => ({ filename, mime_type, data }));

export const listTickets = async () =>
  (await fetchJsonFromStoredBaseUrl(TICKETS_PATH)).json as { url: string; tickets: Ticket[] };

export const getTicket = async (id: string) =>
  (await fetchJsonFromStoredBaseUrl(`${TICKETS_PATH}/${encodeURIComponent(id)}`)).json as {
    url: string;
    ticket: Ticket;
    articles: Article[];
  };

export const createTicket = async (title: string, body: string, files: FileUpload[] = []) =>
  (
    await fetchJsonFromStoredBaseUrl(TICKETS_PATH, {
      method: "POST",
      body: JSON.stringify({ title, body, attachments: toSend(files) }),
    })
  ).json as { id: number; number: string };

export const replyTicket = (id: string, body: string, files: FileUpload[] = []) =>
  fetchJsonFromStoredBaseUrl(`${TICKETS_PATH}/${encodeURIComponent(id)}/articles`, {
    method: "POST",
    body: JSON.stringify({ body, attachments: toSend(files) }),
  });

export const getAttachment = async (ticketId: string, articleId: number, attachmentId: number) => {
  const { filename, mime_type, data } = (
    await fetchJsonFromStoredBaseUrl(
      `${TICKETS_PATH}/${encodeURIComponent(ticketId)}/attachments/${articleId}/${attachmentId}`
    )
  ).json as { filename: string; mime_type: string; data: string };
  const bytes = Uint8Array.from(atob(data), c => c.charCodeAt(0));
  return { filename, blob: new Blob([bytes], { type: mime_type }) };
};

// Older relays give neither the type nor the id of an attachment.
export const isImage = (mimeType?: string) => Boolean(mimeType?.startsWith("image/"));

export const setTicketState = (id: string, state: "open" | "closed") =>
  fetchJsonFromStoredBaseUrl(`${TICKETS_PATH}/${encodeURIComponent(id)}`, {
    method: "PUT",
    body: JSON.stringify({ state }),
  });

export const STATES = ["new", "open", "pending reminder", "pending close", "closed", "merged"] as const;

export const stateKey = (state: string) =>
  (STATES as readonly string[]).includes(state) ? state.replace(" ", "_") : "other";

export const stateColor = (state: string): "info" | "warning" | "success" | "default" => {
  if (state === "new" || state === "open") return "info";
  if (state.startsWith("pending")) return "warning";
  if (state === "closed" || state === "merged") return "success";
  return "default";
};

export const isClosed = (state: string) => state === "closed" || state === "merged";

// Agent replies are HTML: shown as plain text, never injected into the page.
export const articleText = (article: Pick<Article, "body" | "content_type">) => {
  if (!article.content_type.includes("html")) return article.body.trim();
  const doc = new DOMParser().parseFromString(article.body, "text/html");
  doc.querySelectorAll("script, style").forEach(el => el.remove());
  doc.querySelectorAll("br").forEach(br => br.replaceWith("\n"));
  doc.querySelectorAll("p, div, li, blockquote, tr, h1, h2, h3, h4").forEach(el => el.append("\n"));
  return (doc.body.textContent ?? "").replace(/\n{3,}/g, "\n\n").trim();
};

export const zammadTicketUrl = (url: string, id: number) => `${url}/#ticket/zoom/${id}`;

// Last version of each ticket the admin has opened, by ticket id: anything updated since then has moved on.
export type SeenTickets = Record<string, string>;

export const seenStoreKey = (userId: string | null) => `watcha.tickets_seen.${userId ?? ""}`;

export const isUnread = (ticket: Pick<Ticket, "id" | "updated_at">, seen: SeenTickets | undefined) =>
  seen !== undefined && (seen[ticket.id] === undefined || ticket.updated_at > seen[ticket.id]);

export const withSeen = (seen: SeenTickets | undefined, tickets: Pick<Ticket, "id" | "updated_at">[]) => ({
  ...seen,
  ...Object.fromEntries(tickets.map(t => [String(t.id), t.updated_at])),
});
