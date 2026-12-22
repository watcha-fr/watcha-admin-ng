import { resolveHomeserver, trimBaseUrl } from "./homeserver";

const answers =
  (routes: Record<string, unknown>) =>
  async (url: RequestInfo | URL): Promise<Response> => {
    const body = routes[String(url)];
    return body === undefined ? new Response("", { status: 404 }) : new Response(JSON.stringify(body));
  };

describe("trimBaseUrl", () => {
  it("drops trailing slashes and spaces", () => {
    expect(trimBaseUrl(" https://villeurbanne-core.watcha.fr/ ")).toBe("https://villeurbanne-core.watcha.fr");
  });
});

describe("resolveHomeserver", () => {
  it("keeps an address that answers as a Matrix server", async () => {
    const fetcher = answers({ "https://watchatest-core.watcha.fr/_matrix/client/versions": { versions: [] } });
    expect(await resolveHomeserver("https://watchatest-core.watcha.fr/", fetcher as typeof fetch)).toBe(
      "https://watchatest-core.watcha.fr"
    );
  });

  it("follows the .well-known of an Element address", async () => {
    const fetcher = answers({
      "https://equipes.villeurbanne.fr/.well-known/matrix/client": {
        "m.homeserver": { base_url: "https://villeurbanne-core.watcha.fr/" },
      },
    });
    expect(await resolveHomeserver("https://equipes.villeurbanne.fr/", fetcher as typeof fetch)).toBe(
      "https://villeurbanne-core.watcha.fr"
    );
  });

  it("leaves the address alone when nothing answers", async () => {
    expect(await resolveHomeserver("https://nowhere.example/", answers({}) as typeof fetch)).toBe(
      "https://nowhere.example"
    );
  });
});
