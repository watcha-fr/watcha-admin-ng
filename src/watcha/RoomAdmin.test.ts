import { HttpError } from "react-admin";

import { makeRoomAdminErrorMessage, powerLevelOf } from "./RoomAdmin";

describe("powerLevelOf", () => {
  const levels = { users: { "@admin:example.org": 100, "@mod:example.org": 50 }, users_default: 0 };

  it("reads the user's level, else the default", () => {
    expect(powerLevelOf("@admin:example.org", { levels, creators: [] })).toBe(100);
    expect(powerLevelOf("@mod:example.org", { levels, creators: [] })).toBe(50);
    expect(powerLevelOf("@other:example.org", { levels, creators: [] })).toBe(0);
  });

  it("counts room creators as administrators", () => {
    expect(powerLevelOf("@creator:example.org", { levels, creators: ["@creator:example.org"] })).toBe(Infinity);
  });

  it("falls back to 0 without power levels", () => {
    expect(powerLevelOf("@admin:example.org", { creators: [] })).toBe(0);
  });
});

describe("makeRoomAdminErrorMessage", () => {
  it("explains a room no local account administers", () => {
    const error = new HttpError("x", 400, {
      errcode: "M_UNKNOWN",
      error: "No local admin user in room with power to update power levels.",
    });
    expect(makeRoomAdminErrorMessage(error)).toBe("watcha.rooms.make_admin.no_local_admin");
  });

  it("falls back to a generic message", () => {
    expect(makeRoomAdminErrorMessage(new Error("boom"))).toBe("watcha.rooms.make_admin.error");
  });
});
