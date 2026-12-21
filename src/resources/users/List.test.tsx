import { describe, it, expect, vi, beforeEach } from "vitest";

// userFilterDefaults is the guest-visibility security boundary; isMAS and GetConfig are its only inputs.

const isMASMock = vi.fn();
const getConfigMock = vi.fn();

vi.mock("../../providers/data/mas", async importOriginal => ({
  ...(await importOriginal<typeof import("../../providers/data/mas")>()),
  isMAS: () => isMASMock(),
}));
vi.mock("../../utils/config", async importOriginal => ({
  ...(await importOriginal<typeof import("../../utils/config")>()),
  GetConfig: () => getConfigMock(),
}));

import { userFilterDefaults, watchaUserFilterDefaults } from "./List"; // watcha!

beforeEach(() => {
  vi.clearAllMocks();
});

describe("userFilterDefaults", () => {
  it("returns {} in MAS mode (provider forces guests=false)", () => {
    isMASMock.mockReturnValue(true);
    getConfigMock.mockReturnValue({ externalAuthProvider: true });

    expect(userFilterDefaults()).toEqual({});
  });

  it("hides guests under a non-MAS external auth provider", () => {
    isMASMock.mockReturnValue(false);
    getConfigMock.mockReturnValue({ externalAuthProvider: true });

    expect(userFilterDefaults()).toEqual({ guests: false });
  });

  it("applies no defaults for a non-MAS deployment without external auth", () => {
    isMASMock.mockReturnValue(false);
    getConfigMock.mockReturnValue({ externalAuthProvider: false });

    expect(userFilterDefaults()).toEqual({});
  });

  it("applies no defaults when externalAuthProvider is unset", () => {
    isMASMock.mockReturnValue(false);
    getConfigMock.mockReturnValue({ externalAuthProvider: undefined });

    expect(userFilterDefaults()).toEqual({});
  });
});

// watcha+
describe("watchaUserFilterDefaults", () => {
  it("hides deactivated and locked accounts when the list opens", () => {
    isMASMock.mockReturnValue(false);
    expect(watchaUserFilterDefaults()).toEqual({ deactivated: false, locked: false });
  });

  it("leaves MAS deployments alone", () => {
    isMASMock.mockReturnValue(true);
    expect(watchaUserFilterDefaults()).toEqual({});
  });
});
// +watcha
