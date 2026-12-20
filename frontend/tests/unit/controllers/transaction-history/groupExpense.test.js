// @vitest-environment jsdom

// =============================================================================
// frontend/tests/unit/controllers/transaction-history/groupExpense.test.js
// -----------------------------------------------------------------------------
// Unit tests for the group expense navigation controllers
// =============================================================================

import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import {
  useHandleEditGroupExpense,
  useHandleDeleteGroupExpense,
} from "../../../../src/controllers/transaction-history/groupExpense";

// Mock dependencies
vi.mock("react-hot-toast", () => ({
  toast: {
    error: vi.fn(),
    success: vi.fn(),
  },
}));

import { toast } from "react-hot-toast";

describe("useHandleEditGroupExpense", () => {
  const mockNavigate = vi.fn();
  const friendId = "friend_123";

  const renderEditHook = (friendIdArg = friendId) => {
    return renderHook(() => useHandleEditGroupExpense(mockNavigate, friendIdArg));
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns handleEditGroupExpense function", () => {
    const { result } = renderEditHook();
    expect(typeof result.current.handleEditGroupExpense).toBe("function");
  });

  it("navigates to expense edit page with original expense id and return context", () => {
    const { result } = renderEditHook();

    const tx = { _id: "tx_42", title: "Groceries" };
    act(() => {
      result.current.handleEditGroupExpense(tx);
    });

    expect(mockNavigate).toHaveBeenCalledTimes(1);
    expect(mockNavigate).toHaveBeenCalledWith(
      "/expense/edit",
      expect.objectContaining({
        state: expect.objectContaining({
          originalExpense: { _id: "tx_42" },
          returnToChatFriendId: "friend_123",
        }),
      })
    );
  });

  it("passes the friendId given to the hook into the navigation state", () => {
    const { result } = renderEditHook("friend_999");

    act(() => {
      result.current.handleEditGroupExpense({ _id: "tx_1" });
    });

    expect(mockNavigate).toHaveBeenCalledWith(
      "/expense/edit",
      expect.objectContaining({
        state: expect.objectContaining({
          returnToChatFriendId: "friend_999",
        }),
      })
    );
  });

  it("handles transactions without a title or extra fields", () => {
    const { result } = renderEditHook();

    act(() => {
      result.current.handleEditGroupExpense({ _id: "tx_7" });
    });

    expect(mockNavigate).toHaveBeenCalledWith(
      "/expense/edit",
      expect.objectContaining({
        state: expect.objectContaining({
          originalExpense: { _id: "tx_7" },
        }),
      })
    );
  });
});

describe("useHandleDeleteGroupExpense", () => {
  const mockNavigate = vi.fn();

  const renderDeleteHook = () => {
    return renderHook(() => useHandleDeleteGroupExpense(mockNavigate));
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns handleDeleteGroupExpense function", () => {
    const { result } = renderDeleteHook();
    expect(typeof result.current.handleDeleteGroupExpense).toBe("function");
  });

  it("navigates to trip details using group object _id", () => {
    const { result } = renderDeleteHook();

    const tx = { _id: "tx_1", group: { _id: "trip_1" } };
    act(() => {
      result.current.handleDeleteGroupExpense(tx);
    });

    expect(mockNavigate).toHaveBeenCalledTimes(1);
    expect(mockNavigate).toHaveBeenCalledWith(
      "/tripDetails/trip_1#tx_1",
      expect.objectContaining({
        state: { highlightExpenseId: "tx_1" },
      })
    );
    expect(toast.error).not.toHaveBeenCalled();
  });

  it("navigates when group is a plain string id", () => {
    const { result } = renderDeleteHook();

    const tx = { _id: "tx_2", group: "trip_2" };
    act(() => {
      result.current.handleDeleteGroupExpense(tx);
    });

    expect(mockNavigate).toHaveBeenCalledWith(
      "/tripDetails/trip_2#tx_2",
      expect.objectContaining({
        state: { highlightExpenseId: "tx_2" },
      })
    );
    expect(toast.error).not.toHaveBeenCalled();
  });

  it("navigates using the flat groupId field when group is missing", () => {
    const { result } = renderDeleteHook();

    const tx = { _id: "tx_3", groupId: "trip_3" };
    act(() => {
      result.current.handleDeleteGroupExpense(tx);
    });

    expect(mockNavigate).toHaveBeenCalledWith(
      "/tripDetails/trip_3#tx_3",
      expect.objectContaining({
        state: { highlightExpenseId: "tx_3" },
      })
    );
  });

  it("shows an error toast when no group details are found", () => {
    const { result } = renderDeleteHook();

    const tx = { _id: "tx_4", group: null };
    act(() => {
      result.current.handleDeleteGroupExpense(tx);
    });

    expect(mockNavigate).not.toHaveBeenCalled();
    expect(toast.error).toHaveBeenCalledWith(
      "Group details not found for this expense."
    );
  });

  it("shows an error toast when group is a non-string object without _id and no groupId", () => {
    const { result } = renderDeleteHook();

    const tx = { _id: "tx_5", group: { name: "No ID" } };
    act(() => {
      result.current.handleDeleteGroupExpense(tx);
    });

    expect(mockNavigate).not.toHaveBeenCalled();
    expect(toast.error).toHaveBeenCalledWith(
      "Group details not found for this expense."
    );
  });

  it("shows an error toast for a transaction with no group information at all", () => {
    const { result } = renderDeleteHook();

    act(() => {
      result.current.handleDeleteGroupExpense({ _id: "tx_6" });
    });

    expect(mockNavigate).not.toHaveBeenCalled();
    expect(toast.error).toHaveBeenCalled();
  });
});
