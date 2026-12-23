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
  awaiting_reply?: boolean;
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
  size: string | null;
  mime_type: string;
  // Placed in the text of the message rather than listed under it.
  inline?: boolean;
}

// A file to send, read in the browser: base64 data without the "data:" prefix.
export interface FileUpload {
  filename: string;
  mime_type: string;
  data: string;
  size: number;
  inline?: boolean;
}

export const ACCEPTED_TYPES = ["image/png", "image/jpeg", "image/gif", "image/webp", "application/pdf", "text/plain"];
export const MAX_FILES = 5;
export const MAX_FILE_SIZE = 10 * 1024 * 1024;
export const MAX_FILES_SIZE = 20 * 1024 * 1024;
// Images that Zammad accepts in the text of a message; the others stay attachments.
export const INLINE_TYPES = ["image/png", "image/jpeg"];
// Where an image sits in the text sent to the relay: the n-th mark takes the n-th inline image.
export const IMAGE_MARK = "\ufffc";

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

const toSend = (files: FileUpload[]) =>
  files.map(({ filename, mime_type, data, inline }) => ({ filename, mime_type, data, inline: Boolean(inline) }));

// Name of a pasted screenshot, which comes without one.
export const captureName = (type: string, index = 0) =>
  `capture-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-")}${index ? `-${index + 1}` : ""}.${type.split("/")[1]}`;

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
export type ArticlePart = { text: string } | { image: number };

// The message as text and images in their place; an HTML reply is reduced to its text, never run.
export const articleParts = (article: Pick<Article, "id" | "body" | "content_type">): ArticlePart[] => {
  let text = article.body;
  if (article.content_type.includes("html")) {
    const doc = new DOMParser().parseFromString(article.body, "text/html");
    doc.querySelectorAll("script, style").forEach(el => el.remove());
    doc.querySelectorAll("img").forEach(img => {
      const found = /\/api\/v1\/ticket_attachment\/\d+\/(\d+)\/(\d+)/.exec(img.getAttribute("src") ?? "");
      img.replaceWith(found && Number(found[1]) === article.id ? `${IMAGE_MARK}${found[2]}${IMAGE_MARK}` : "");
    });
    doc.querySelectorAll("br").forEach(br => br.replaceWith("\n"));
    doc.querySelectorAll("p, div, li, blockquote, tr, h1, h2, h3, h4").forEach(el => el.append("\n"));
    text = (doc.body.textContent ?? "").replace(/\n{3,}/g, "\n\n");
  }
  return text.split(new RegExp(`${IMAGE_MARK}(\\d+)${IMAGE_MARK}`)).flatMap((piece, i): ArticlePart[] => {
    if (i % 2 === 1) return [{ image: Number(piece) }];
    const trimmed = piece.replace(/^\s*\n/, "").trimEnd();
    return trimmed.trim() ? [{ text: trimmed }] : [];
  });
};

export const zammadTicketUrl = (url: string, id: number) => `${url}/#ticket/zoom/${id}`;

// The support wrote last on a ticket still open: it awaits this server, for all its admins until one replies or closes it.
export const awaitsReply = (ticket: Pick<Ticket, "awaiting_reply">) => ticket.awaiting_reply === true;
