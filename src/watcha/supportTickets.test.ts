import {
  articleText,
  filesProblem,
  isImage,
  isClosed,
  isUnread,
  seenStoreKey,
  stateColor,
  stateKey,
  withSeen,
  zammadTicketUrl,
} from "./supportTickets";

describe("articleText", () => {
  it("keeps plain text as is", () => {
    expect(articleText({ body: " Bonjour <b>\n", content_type: "text/plain" })).toBe("Bonjour <b>");
  });

  it("turns an HTML reply into text without running it", () => {
    const body =
      '<div>Bonjour,</div><div><br></div><p>C\'est corrigé.<img src=x onerror="alert(1)"></p><script>alert(2)</script>';
    expect(articleText({ body, content_type: "text/html" })).toBe("Bonjour,\n\nC'est corrigé.");
  });
});

describe("ticket state", () => {
  it("maps Zammad states to labels and colors", () => {
    expect(stateKey("pending reminder")).toBe("pending_reminder");
    expect(stateKey("whatever")).toBe("other");
    expect(stateColor("new")).toBe("info");
    expect(stateColor("pending close")).toBe("warning");
    expect(stateColor("closed")).toBe("success");
    expect(isClosed("merged")).toBe(true);
    expect(isClosed("open")).toBe(false);
  });

  it("links to the ticket in Zammad", () => {
    expect(zammadTicketUrl("https://support.test", 7)).toBe("https://support.test/#ticket/zoom/7");
  });
});

describe("tickets that moved on", () => {
  const ticket = { id: 7, updated_at: "2026-12-22T17:15:20.000Z" };

  it("counts nothing before the first visit", () => {
    expect(isUnread(ticket, undefined)).toBe(false);
  });

  it("flags a ticket updated since it was opened, or never opened", () => {
    expect(isUnread(ticket, { 7: "2026-12-22T17:15:20.000Z" })).toBe(false);
    expect(isUnread(ticket, { 7: "2026-12-22T17:04:37.000Z" })).toBe(true);
    expect(isUnread(ticket, {})).toBe(true);
  });

  it("remembers the opened version", () => {
    const seen = withSeen({ 3: "a" }, [ticket]);
    expect(seen).toEqual({ 3: "a", 7: "2026-12-22T17:15:20.000Z" });
    expect(isUnread(ticket, seen)).toBe(false);
    expect(seenStoreKey("@a:b")).toBe("watcha.tickets_seen.@a:b");
  });
});

describe("filesProblem", () => {
  const png = (size: number) => ({ size, type: "image/png" });

  it("accepts images, PDF and text within the limits", () => {
    expect(filesProblem([], [png(100), { size: 5, type: "application/pdf" }])).toBeUndefined();
  });

  it("says what is wrong", () => {
    expect(filesProblem([], [{ size: 1, type: "text/html" }])).toBe("watcha.tickets.files.type");
    expect(filesProblem([png(1), png(1), png(1)], [png(1), png(1), png(1)])).toBe("watcha.tickets.files.count");
    expect(filesProblem([], [png(10 * 1024 * 1024 + 1)])).toBe("watcha.tickets.files.size");
    expect(filesProblem([png(9e6), png(9e6)], [png(9e6)])).toBe("watcha.tickets.files.total");
  });
});

describe("isImage", () => {
  it("copes with an attachment without type", () => {
    expect(isImage("image/png")).toBe(true);
    expect(isImage("application/pdf")).toBe(false);
    expect(isImage(undefined)).toBe(false);
  });
});
