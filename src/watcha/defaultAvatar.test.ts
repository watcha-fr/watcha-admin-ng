import { describe, expect, it } from "vitest";

import { colorIndexOf, initialOf } from "./defaultAvatar";

describe("default avatar", () => {
  it("takes Element's initial", () => {
    expect(initialOf("@alice:watcha.fr")).toBe("A");
    expect(initialOf("élodie")).toBe("É");
    expect(initialOf("@")).toBe("@");
    expect(initialOf("")).toBeUndefined();
  });

  it("picks the colour from the character sum, from 1 to 6", () => {
    expect(colorIndexOf("a")).toBe((97 % 6) + 1);
    expect(colorIndexOf("@alice:watcha.fr")).toBeGreaterThanOrEqual(1);
    expect(colorIndexOf("@alice:watcha.fr")).toBeLessThanOrEqual(6);
  });
});
