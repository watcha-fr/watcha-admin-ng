import {
  articleParts,
  awaitsReply,
  filesProblem,
  isImage,
  isClosed,
  stateColor,
  stateKey,
  zammadTicketUrl,
} from "./supportTickets";

describe("articleParts", () => {
  it("keeps plain text as is", () => {
    expect(articleParts({ id: 1, body: " Bonjour <b>\n", content_type: "text/plain" })).toEqual([
      { text: " Bonjour <b>" },
    ]);
  });

  it("turns an HTML reply into text without running it", () => {
    const body =
      '<div>Bonjour,</div><div><br></div><p>C\'est corrigé.<img src=x onerror="alert(1)"></p><script>alert(2)</script>';
    expect(articleParts({ id: 1, body, content_type: "text/html" })).toEqual([{ text: "Bonjour,\n\nC'est corrigé." }]);
  });

  it("puts the images of the message in their place", () => {
    const body =
      '<div>Voici :</div><img src="/api/v1/ticket_attachment/2/19/5?view=inline"><div>et</div>' +
      '<img src="/api/v1/ticket_attachment/2/18/6?view=inline"><img src="/api/v1/ticket_attachment/2/19/7">';
    expect(articleParts({ id: 19, body, content_type: "text/html" })).toEqual([
      { text: "Voici :" },
      { image: 5 },
      { text: "et" },
      { image: 7 },
    ]);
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

describe("awaitsReply", () => {
  it("follows the flag of the relay, absent on older relays", () => {
    expect(awaitsReply({ awaiting_reply: true })).toBe(true);
    expect(awaitsReply({ awaiting_reply: false })).toBe(false);
    expect(awaitsReply({})).toBe(false);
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
