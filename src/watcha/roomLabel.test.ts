import { isDirect, joinNames, memberNames } from "./roomLabel";

const member = (id: string, membership: string, displayname?: string) => ({
  type: "m.room.member",
  state_key: id,
  content: { membership, displayname },
});

describe("memberNames", () => {
  it("keeps joined and invited members, by display name, sorted", () => {
    const state = [
      { type: "m.room.create" },
      member("@zoe:x", "join", "Zoé"),
      member("@bob:x", "invite"),
      member("@old:x", "leave", "Parti"),
      member("@amy:x", "join", "Amy"),
    ];
    expect(memberNames(state)).toEqual(["@bob:x", "Amy", "Zoé"]);
  });
});

describe("joinNames", () => {
  const others = (n: number) => `et ${n} autres`;
  it("joins two or three names with 'and'", () => {
    expect(joinNames(["A"], "et", others)).toBe("A");
    expect(joinNames(["A", "B"], "et", others)).toBe("A et B");
    expect(joinNames(["A", "B", "C"], "et", others)).toBe("A, B et C");
  });
  it("counts the rest beyond three", () => {
    expect(joinNames(["A", "B", "C", "D", "E"], "et", others)).toBe("A, B, C et 2 autres");
  });
});

describe("isDirect", () => {
  it("finds the room in m.direct", () => {
    expect(isDirect({ "@b:x": ["!a:x", "!r:x"] }, "!r:x")).toBe(true);
    expect(isDirect({ "@b:x": ["!a:x"] }, "!r:x")).toBe(false);
    expect(isDirect(undefined, "!r:x")).toBe(false);
  });
});
