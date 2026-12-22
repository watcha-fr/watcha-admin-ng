import { watchaSortField } from "../synapse/dataProvider";

describe("watchaSortField", () => {
  it("renames the console columns Synapse knows under another name", () => {
    expect(watchaSortField("users", "creation_ts_ms")).toBe("creation_ts");
    expect(watchaSortField("users", "avatar_src")).toBe("avatar_url");
  });

  it("falls back to the name for a user sort Synapse refuses", () => {
    expect(watchaSortField("users", "erased")).toBe("name");
    expect(watchaSortField("users", "locked")).toBe("locked");
  });

  it("leaves other resources alone", () => {
    expect(watchaSortField("rooms", "joined_members")).toBe("joined_members");
  });
});
