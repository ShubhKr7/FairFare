// @vitest-environment jsdom

// =============================================================================
// frontend/tests/unit/controllers/quick-add-expense-modal/groupSelect.test.js
// Unit tests for the quick-add-expense-modal groupSelect controller
// =============================================================================

import { describe, it, expect, vi, afterEach, beforeEach } from "vitest";
import { act, renderHook } from "@testing-library/react";

vi.mock("js-cookie", () => ({
  default: {
    get: vi.fn((key) => (key === "id" ? "user_123" : undefined)),
    set: vi.fn(),
    remove: vi.fn(),
  },
}));

vi.mock("react-hot-toast", () => {
  const mockToastFn = Object.assign(vi.fn(), {
    error: vi.fn(),
    success: vi.fn(),
    loading: vi.fn(),
    dismiss: vi.fn(),
  });
  return {
    default: mockToastFn,
    toast: mockToastFn,
  };
});

vi.mock("../../../../src/utils/api", () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

import { useGroupSelect } from "../../../../src/controllers/quick-add-expense-modal/groupSelect";
import api from "../../../../src/utils/api";

describe("useGroupSelect controller", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Mock localStorage
    const localStorageMock = (() => {
      let store = {};
      return {
        getItem: vi.fn((key) => store[key] || null),
        setItem: vi.fn((key, value) => {
          store[key] = value;
        }),
        removeItem: vi.fn((key) => {
          delete store[key];
        }),
        clear: vi.fn(() => {
          store = {};
        }),
      };
    })();
    Object.defineProperty(global, "localStorage", {
      value: localStorageMock,
      writable: true,
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("fetches group metadata and stores in localStorage on successful fetch", async () => {
    const mockGroup = { _id: "group_123", name: "Work Group", members: [{ _id: "user_1", username: "alice" }] };

    api.get.mockResolvedValueOnce({ status: 200, data: mockGroup });

    const navigate = vi.fn();
    const onClose = vi.fn();

    const { result } = renderHook(
      () => useGroupSelect({
        description: "Test Expense",
        amount: "500",
        onClose,
        navigate
      })
    );

    await act(async () => {
      await result.current.handleGroupSelect(mockGroup);
    });

    expect(localStorage.setItem).toHaveBeenCalledWith("currentGroup", JSON.stringify(mockGroup));
    expect(localStorage.setItem).toHaveBeenCalledWith("tripMembers", JSON.stringify([{ _id: "user_1", username: "alice" }]));
    expect(onClose).toHaveBeenCalled();
    expect(navigate).toHaveBeenCalledWith("/add-expense", {
      state: {
        propGroupId: "group_123",
        prefillTitle: "Test Expense",
        prefillAmount: "500",
      },
    });
  });

  it("falls back to storing group object when fetch fails", async () => {
    const mockGroup = { _id: "group_123", name: "Work Group" };

    api.get.mockRejectedValueOnce(new Error("Network error"));

    const navigate = vi.fn();
    const onClose = vi.fn();

    const { result } = renderHook(
      () => useGroupSelect({
        description: "Test Expense",
        amount: "500",
        onClose,
        navigate
      })
    );

    await act(async () => {
      await result.current.handleGroupSelect(mockGroup);
    });

    expect(localStorage.setItem).toHaveBeenCalledWith("currentGroup", JSON.stringify(mockGroup));
    expect(onClose).toHaveBeenCalled();
  });

  it("navigates to /add-expense with state after group select", async () => {
    const mockNavigate = vi.fn();
    const mockOnClose = vi.fn();
    const mockGroup = { _id: "group_123", name: "Work Group" };

    api.get.mockResolvedValueOnce({ status: 200, data: mockGroup });

    const { result } = renderHook(
      () => useGroupSelect({
        description: "Test Expense",
        amount: "500",
        onClose: mockOnClose,
        navigate: mockNavigate
      })
    );

    await act(async () => {
      await result.current.handleGroupSelect(mockGroup);
    });

    expect(mockNavigate).toHaveBeenCalledWith("/add-expense", {
      state: {
        propGroupId: "group_123",
        prefillTitle: "Test Expense",
        prefillAmount: "500",
      },
    });
    expect(mockOnClose).toHaveBeenCalled();
  });

  it("stores nothing in localStorage when the fetch resolves with a non-200 status", async () => {
    const mockGroup = { _id: "group_123", name: "Work Group" };

    api.get.mockResolvedValueOnce({ status: 500, data: {} });

    const navigate = vi.fn();
    const onClose = vi.fn();

    const { result } = renderHook(
      () => useGroupSelect({
        description: "Test Expense",
        amount: "500",
        onClose,
        navigate
      })
    );

    await act(async () => {
      await result.current.handleGroupSelect(mockGroup);
    });

    expect(localStorage.setItem).not.toHaveBeenCalled();
    expect(onClose).toHaveBeenCalled();
    expect(navigate).toHaveBeenCalled();
  });

  it("tolerates a group without an _id (undefined propGroupId)", async () => {
    const mockGroup = { name: "Work Group" };

    api.get.mockRejectedValueOnce(new Error("no id"));

    const navigate = vi.fn();
    const onClose = vi.fn();

    const { result } = renderHook(
      () => useGroupSelect({
        description: "Test Expense",
        amount: "500",
        onClose,
        navigate
      })
    );

    await act(async () => {
      await result.current.handleGroupSelect(mockGroup);
    });

    expect(navigate).toHaveBeenCalledWith("/add-expense", {
      state: {
        propGroupId: undefined,
        prefillTitle: "Test Expense",
        prefillAmount: "500",
      },
    });
  });
});