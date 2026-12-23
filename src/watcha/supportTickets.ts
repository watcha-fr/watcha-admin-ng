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
  attachments: { filename: string; size: string }[];
}

export const listTickets = async () =>
  (await fetchJsonFromStoredBaseUrl(TICKETS_PATH)).json as { url: string; tickets: Ticket[] };

export const getTicket = async (id: string) =>
  (await fetchJsonFromStoredBaseUrl(`${TICKETS_PATH}/${encodeURIComponent(id)}`)).json as {
    url: string;
    ticket: Ticket;
    articles: Article[];
  };

export const createTicket = async (title: string, body: string) =>
  (await fetchJsonFromStoredBaseUrl(TICKETS_PATH, { method: "POST", body: JSON.stringify({ title, body }) })).json as {
    id: number;
    number: string;
  };

export const replyTicket = (id: string, body: string) =>
  fetchJsonFromStoredBaseUrl(`${TICKETS_PATH}/${encodeURIComponent(id)}/articles`, {
    method: "POST",
    body: JSON.stringify({ body }),
  });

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
