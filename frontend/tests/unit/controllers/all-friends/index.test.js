import { describe, it, expect, vi } from "vitest";

// Mock the underlying modules so the barrel can be imported without pulling
// in jsdom-only dependencies (api, cookies, react-hot-toast, ...).
vi.mock("../../../../src/utils/api", () => ({
  __esModule: true,
  default: { get: vi.fn(), post: vi.fn() },
}));
vi.mock("js-cookie", () => ({
  __esModule: true,
  default: { get: vi.fn() },
}));
vi.mock("../../../../src/utils/dashboardCache", () => ({
  getDashboardSnapshot: vi.fn(),
}));
vi.mock("react-hot-toast", () => ({
  __esModule: true,
  default: { success: vi.fn(), error: vi.fn() },
  toast: { success: vi.fn(), error: vi.fn() },
}));

import * as controllers from "../../../../src/controllers/all-friends";

describe("all-friends controllers barrel", () => {
  it("re-exports every controller hook", () => {
    const expected = [
      "useLoadUser",
      "useSyncUser",
      "usePollBalances",
      "useScrollEffects",
      "useDeleteFriend",
      "useFriendsList",
      "useNavigation",
    ];

    for (const name of expected) {
      expect(typeof controllers[name]).toBe("function");
    }
    expect(Object.keys(controllers).sort()).toEqual(expected.sort());
  });
});
