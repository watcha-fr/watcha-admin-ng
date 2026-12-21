import { HttpError } from "react-admin";
import { describe, expect, it } from "vitest";

import { getResourceConfig } from "../synapse/dataProvider";
import {
  dropUnchangedUserFields,
  emailAsThreepid,
  forIdentityProvider,
  userCreateErrorMessage,
  watchaRegisterBody,
} from "./users";

const users = getResourceConfig("users") as ReturnType<typeof getResourceConfig> & {
  create: (data: object) => { endpoint: string; method: string; body: unknown };
};

describe("création d'un compte", () => {
  it("passe par le hub quand l'identifiant est vide", () => {
    const create = users.create({ id: "", email: "a@example.org", displayname: "A", admin: false, send_email: false });
    expect(create.endpoint).toBe("/_matrix/client/r0/watcha_register");
    expect(create.method).toBe("POST");
    expect(create.body).toEqual({ email: "a@example.org", displayname: "A", admin: false, send_email: false });
  });

  it("envoie le courriel de bienvenue par défaut", () => {
    expect(watchaRegisterBody({ id: "", email: "a@example.org" }).send_email).toBe(true);
  });

  it("préprovisionne par le PUT admin quand l'identifiant est donné, l'adresse glissée dans les threepids", () => {
    localStorage.setItem("home_server", "example.org");
    const create = users.create({ id: "jdupont", email: "j@example.org", send_email: true });
    expect(create.method).toBe("PUT");
    expect(create.endpoint).toBe("/_synapse/admin/v2/users/@jdupont:example.org");
    expect(create.body).toEqual({ id: "jdupont", threepids: [{ medium: "email", address: "j@example.org" }] });
  });

  it("ne duplique pas une adresse déjà listée", () => {
    const threepids = [{ medium: "email", address: "j@example.org" }];
    expect(emailAsThreepid({ id: "j", email: "j@example.org", threepids }).threepids).toEqual(threepids);
  });

  it("lit la réponse du hub, qui ne porte que l'identifiant", () => {
    expect(users.map({ user_id: "@abc:example.org" })).toEqual({ id: "@abc:example.org" });
  });

  it("lit la réponse du PUT comme un compte Synapse", () => {
    expect(users.map({ name: "@j:example.org" })).toMatchObject({ id: "@j:example.org" });
  });
});

describe("import en mode keycloak", () => {
  it("fait de l'identifiant du fichier le nom Keycloak et prend l'adresse dans les threepids", () => {
    const record = forIdentityProvider({ id: "jdupont", displayname: "J", threepids: "email:j@example.org" });
    expect(record).toMatchObject({ keycloak_username: "jdupont", localpart_id: "jdupont", email: "j@example.org" });
    expect(record).not.toHaveProperty("id");
  });
});

describe("enregistrement d'un compte", () => {
  it("n'envoie pas deactivated, threepids ni external_ids inchangés", () => {
    const previousData = {
      id: "@j:example.org",
      deactivated: true,
      locked: false,
      threepids: [{ medium: "email", address: "j@example.org" }],
      external_ids: [{ auth_provider: "oidc", external_id: "1" }],
    };
    const params = { id: previousData.id, data: { ...previousData, locked: true }, previousData };
    expect(dropUnchangedUserFields(params).data).toEqual({ id: "@j:example.org", locked: true });
  });

  it("garde un champ modifié", () => {
    const previousData = { id: "@j:example.org", threepids: [] };
    const threepids = [{ medium: "email", address: "new@example.org" }];
    const params = { id: previousData.id, data: { ...previousData, threepids }, previousData };
    expect(dropUnchangedUserFields(params).data.threepids).toEqual(threepids);
  });
});

describe("erreur de création", () => {
  it("traduit un compte déjà existant", () => {
    const error = new HttpError("M_USER_IN_USE (400): User ID already taken.", 400, { errcode: "M_USER_IN_USE" });
    expect(userCreateErrorMessage(error)).toBe("watcha.users.errors.already_exists");
  });

  it("laisse passer les autres erreurs", () => {
    expect(userCreateErrorMessage(new Error("boom"))).toBe("boom");
  });
});
