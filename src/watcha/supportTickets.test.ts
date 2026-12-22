import { articleText, isClosed, stateColor, stateKey, zammadTicketUrl } from "./supportTickets";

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
