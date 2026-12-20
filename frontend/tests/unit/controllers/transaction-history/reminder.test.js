// @vitest-environment jsdom

// =============================================================================
// frontend/tests/unit/controllers/transaction-history/reminder.test.js
// -----------------------------------------------------------------------------
// Unit tests for the reminder controller hooks
// =============================================================================

import { describe, it, expect, vi, beforeEach } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { useConfirmSendReminder, useHandleSendReminder } from "../../../../src/controllers/transaction-history/reminder";

// Mock dependencies
vi.mock("react-hot-toast", () => ({
  toast: {
    error: vi.fn(),
    success: vi.fn(),
  },
}));

import { toast } from "react-hot-toast";

describe("useConfirmSendReminder", () => {
  it("returns confirmSendReminder function", () => {
    const setShowReminderConfirm = vi.fn();
    const { result } = renderHook(() =>
      useConfirmSendReminder(100, setShowReminderConfirm)
    );
    expect(typeof result.current.confirmSendReminder).toBe("function");
  });

  it("shows error when balance is 0", () => {
    const setShowReminderConfirm = vi.fn();
    const { result } = renderHook(() =>
      useConfirmSendReminder(0, setShowReminderConfirm)
    );

    act(() => {
      result.current.confirmSendReminder();
    });

    expect(toast.error).toHaveBeenCalledWith("No balance to remind.");
    expect(setShowReminderConfirm).not.toHaveBeenCalled();
  });

  it("shows error when balance is negative (owes money)", () => {
    const setShowReminderConfirm = vi.fn();
    const { result } = renderHook(() =>
      useConfirmSendReminder(-50, setShowReminderConfirm)
    );

    act(() => {
      result.current.confirmSendReminder();
    });

    expect(toast.error).toHaveBeenCalledWith("You owe money. Cannot send reminder.");
    expect(setShowReminderConfirm).not.toHaveBeenCalled();
  });

  it("opens reminder modal when balance is positive", () => {
    const setShowReminderConfirm = vi.fn();
    const { result } = renderHook(() =>
      useConfirmSendReminder(100, setShowReminderConfirm)
    );

    act(() => {
      result.current.confirmSendReminder();
    });

    expect(setShowReminderConfirm).toHaveBeenCalledWith(true);
    expect(toast.error).not.toHaveBeenCalled();
  });
});

describe("useHandleSendReminder", () => {
  const mockApi = {
    post: vi.fn(),
  };

  const createHook = (
    userId = "user_123",
    friendId = "friend_456",
    setShowReminderConfirm = vi.fn(),
    setLoading = vi.fn()
  ) => {
    return renderHook(() =>
      useHandleSendReminder(
        mockApi,
        userId,
        friendId,
        setShowReminderConfirm,
        setLoading
      )
    );
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns handleSendReminder function", () => {
    const { result } = createHook();
    expect(typeof result.current.handleSendReminder).toBe("function");
  });

  it("sends reminder and shows success toast", async () => {
    mockApi.post.mockResolvedValue({});

    const { result } = createHook();

    await act(async () => {
      await result.current.handleSendReminder();
    });

    expect(mockApi.post).toHaveBeenCalledWith(
      expect.stringContaining("/user/notify"),
      {
        userId: "user_123",
        friendId: "friend_456",
      }
    );
    expect(toast.success).toHaveBeenCalledWith("Payment reminder sent!");
  });

  it("shows error toast on API failure", async () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    mockApi.post.mockRejectedValue(new Error("Network error"));

    const { result } = createHook();

    await act(async () => {
      await result.current.handleSendReminder();
    });

    expect(toast.error).toHaveBeenCalledWith("Notification not enabled by this friend");

    consoleError.mockRestore();
  });

  it("sets loading to false in finally block", async () => {
    const setLoading = vi.fn();
    const { result } = createHook("user_123", "friend_456", vi.fn(), setLoading);

    mockApi.post.mockRejectedValue(new Error("Network error"));

    await act(async () => {
      await result.current.handleSendReminder();
    });

    expect(setLoading).toHaveBeenLastCalledWith(false);
  });
});