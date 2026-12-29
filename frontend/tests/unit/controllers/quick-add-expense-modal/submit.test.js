// @vitest-environment jsdom

// =============================================================================
// frontend/tests/unit/controllers/quick-add-expense-modal/submit.test.js
// Unit tests for the quick-add-expense-modal submit controller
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
    info: vi.fn(),
  });
  return {
    default: mockToastFn,
    toast: mockToastFn,
  };
});

vi.mock("../../../../src/utils/api", () => ({
  default: {
    post: vi.fn(),
  },
}));

import { useSubmitExpense } from "../../../../src/controllers/quick-add-expense-modal/submit";
import { toast } from "react-hot-toast";
import api from "../../../../src/utils/api";

describe("useSubmitExpense controller", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("shows error when description is missing", () => {
    const setLoading = vi.fn();

    const { result } = renderHook(() =>
      useSubmitExpense({
        mode: "personal",
        description: "",
        amount: "100",
        paidBy: "user_123",
        selectedFriends: [],
        includeMe: true,
        splitMode: "equally",
        customAmounts: {},
        prefillImageRef: { current: null },
        setLoading,
        setSuccessOverlay: vi.fn(),
        onClose: vi.fn(),
        navigate: vi.fn(),
      })
    );

    act(() => {
      result.current.handleSubmit({ preventDefault: vi.fn() });
    });

    expect(toast.error).toHaveBeenCalledWith("Please fill description and amount");
  });

  it("shows error when amount is zero or negative", () => {
    const setLoading = vi.fn();

    const { result } = renderHook(() =>
      useSubmitExpense({
        mode: "personal",
        description: "Coffee",
        amount: "0",
        paidBy: "user_123",
        selectedFriends: [],
        includeMe: true,
        splitMode: "equally",
        customAmounts: {},
        prefillImageRef: { current: null },
        setLoading,
        setSuccessOverlay: vi.fn(),
        onClose: vi.fn(),
        navigate: vi.fn(),
      })
    );

    act(() => {
      result.current.handleSubmit({ preventDefault: vi.fn() });
    });

    expect(toast.error).toHaveBeenCalledWith("Amount must be greater than zero");
  });

  it("shows error when mode is friends and paidBy is not selected", () => {
    const setLoading = vi.fn();

    const { result } = renderHook(() =>
      useSubmitExpense({
        mode: "friends",
        description: "Coffee",
        amount: "100",
        paidBy: undefined,
        selectedFriends: [],
        includeMe: true,
        splitMode: "equally",
        customAmounts: {},
        prefillImageRef: { current: null },
        setLoading,
        setSuccessOverlay: vi.fn(),
        onClose: vi.fn(),
        navigate: vi.fn(),
      })
    );

    act(() => {
      result.current.handleSubmit({ preventDefault: vi.fn() });
    });

    expect(toast.error).toHaveBeenCalledWith("Please select who paid for this expense");
  });

  it("shows error when mode is friends and no friends selected", () => {
    const setLoading = vi.fn();

    const { result } = renderHook(() =>
      useSubmitExpense({
        mode: "friends",
        description: "Coffee",
        amount: "100",
        paidBy: "user_123",
        selectedFriends: [],
        includeMe: true,
        splitMode: "equally",
        customAmounts: {},
        prefillImageRef: { current: null },
        setLoading,
        setSuccessOverlay: vi.fn(),
        onClose: vi.fn(),
        navigate: vi.fn(),
      })
    );

    act(() => {
      result.current.handleSubmit({ preventDefault: vi.fn() });
    });

    expect(toast.error).toHaveBeenCalledWith("Please select at least one friend to split with");
  });

  it("shows error for circular expense where only payer owes", () => {
    const setLoading = vi.fn();

    const { result } = renderHook(() =>
      useSubmitExpense({
        mode: "friends",
        description: "Coffee",
        amount: "100",
        paidBy: "user_123",
        selectedFriends: ["user_123"], // same as payer, no other debtors
        includeMe: true,
        splitMode: "equally",
        customAmounts: {},
        prefillImageRef: { current: null },
        setLoading,
        setSuccessOverlay: vi.fn(),
        onClose: vi.fn(),
        navigate: vi.fn(),
      })
    );

    act(() => {
      result.current.handleSubmit({ preventDefault: vi.fn() });
    });

    expect(toast.error).toHaveBeenCalledWith("You cannot create an expense where only the payer owes money!");
  });

  it("shows error when user is not involved in friends expense", () => {
    const setLoading = vi.fn();

    const { result } = renderHook(() =>
      useSubmitExpense({
        mode: "friends",
        description: "Coffee",
        amount: "100",
        paidBy: "other_user_id",
        selectedFriends: ["friend_123"],
        includeMe: false, // user not involved
        splitMode: "equally",
        customAmounts: {},
        prefillImageRef: { current: null },
        setLoading,
        setSuccessOverlay: vi.fn(),
        onClose: vi.fn(),
        navigate: vi.fn(),
      })
    );

    act(() => {
      result.current.handleSubmit({ preventDefault: vi.fn() });
    });

    expect(toast.error).toHaveBeenCalledWith("You must be involved in the expense (either you paid, or you owe).");
  });

  it("submits personal expense successfully", async () => {
    const mockNavigate = vi.fn();
    const mockSetSuccessOverlay = vi.fn();
    const mockSetLoading = vi.fn();

    vi.spyOn(api, 'post').mockResolvedValueOnce({ status: 201 });

    const { result } = renderHook(() =>
      useSubmitExpense({
        mode: "personal",
        description: "Coffee",
        amount: "100",
        paidBy: "user_123",
        selectedFriends: [],
        includeMe: true,
        splitMode: "equally",
        customAmounts: {},
        prefillImageRef: { current: null },
        setLoading: mockSetLoading,
        setSuccessOverlay: mockSetSuccessOverlay,
        onClose: vi.fn(),
        navigate: mockNavigate,
      })
    );

    await act(async () => {
      await result.current.handleSubmit({ preventDefault: vi.fn() });
    });

    expect(mockSetLoading).toHaveBeenCalledWith(true);
    expect(api.post).toHaveBeenCalled();
    expect(mockSetSuccessOverlay).toHaveBeenCalledWith({ amount: 100, description: "Coffee" });
    // navigate is inside setTimeout(2500), need to advance timers
    vi.advanceTimersByTime(2500);
    expect(mockNavigate).toHaveBeenCalledWith("/personal-expenses");
  });

  it("submits friends expense successfully with prefillImageRef", async () => {
    const mockNavigate = vi.fn();
    const mockSetSuccessOverlay = vi.fn();
    const mockSetLoading = vi.fn();

    vi.spyOn(api, 'post').mockResolvedValueOnce({ status: 201 });

    const { result } = renderHook(() =>
      useSubmitExpense({
        mode: "friends",
        description: "Coffee",
        amount: "100",
        paidBy: "user_123",
        selectedFriends: ["friend_123"],
        includeMe: true,
        splitMode: "equally",
        customAmounts: {},
        prefillImageRef: { current: "data:image/png;base64,abc123" },
        setLoading: mockSetLoading,
        setSuccessOverlay: mockSetSuccessOverlay,
        onClose: vi.fn(),
        navigate: mockNavigate,
      })
    );

    await act(async () => {
      await result.current.handleSubmit({ preventDefault: vi.fn() });
    });

    expect(mockSetLoading).toHaveBeenCalledWith(true);
    expect(api.post).toHaveBeenCalled();
    expect(mockSetSuccessOverlay).toHaveBeenCalledWith({ amount: 100, description: "Coffee" });
    // navigate is inside setTimeout(2500), need to advance timers
    vi.advanceTimersByTime(2500);
    expect(mockNavigate).toHaveBeenCalledWith("/dashboard");
  });

  it("validates unequal split totals match", () => {
    const mockSetLoading = vi.fn();

    const { result } = renderHook(() =>
      useSubmitExpense({
        mode: "friends",
        description: "Coffee",
        amount: "100",
        paidBy: "user_123",
        selectedFriends: ["friend_123"],
        includeMe: true,
        splitMode: "unequally",
        customAmounts: { "friend_123": "60" }, // 60 ≠ 100, mismatch
        prefillImageRef: { current: null },
        setLoading: mockSetLoading,
        setSuccessOverlay: vi.fn(),
        onClose: vi.fn(),
        navigate: vi.fn(),
      })
    );

    act(() => {
      result.current.handleSubmit({ preventDefault: vi.fn() });
    });

    expect(toast.error).toHaveBeenCalledWith(
      expect.stringContaining("Total doesn't match!")
    );
  });

  it("submits unequally split expense when totals match", async () => {
    const mockNavigate = vi.fn();
    const mockSetSuccessOverlay = vi.fn();
    const mockSetLoading = vi.fn();

    vi.spyOn(api, 'post').mockResolvedValueOnce({ status: 201 });

    const { result } = renderHook(() =>
      useSubmitExpense({
        mode: "friends",
        description: "Coffee",
        amount: "100",
        paidBy: "user_123",
        selectedFriends: ["friend_123"],
        includeMe: true,
        splitMode: "unequally",
        customAmounts: { "friend_123": "100" }, // matches amount 100
        prefillImageRef: { current: null },
        setLoading: mockSetLoading,
        setSuccessOverlay: mockSetSuccessOverlay,
        onClose: vi.fn(),
        navigate: mockNavigate,
      })
    );

    await act(async () => {
      await result.current.handleSubmit({ preventDefault: vi.fn() });
    });

    expect(mockSetLoading).toHaveBeenCalledWith(true);
    expect(api.post).toHaveBeenCalled();
    expect(mockSetSuccessOverlay).toHaveBeenCalledWith({ amount: 100, description: "Coffee" });
    // navigate is inside setTimeout(2500), need to advance timers
    vi.advanceTimersByTime(2500);
    expect(mockNavigate).toHaveBeenCalledWith("/dashboard");
  });

  it("shows the server error message when the API rejects with one", async () => {
    const consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => {}).mockName("consoleErrorSpy");
    api.post.mockRejectedValueOnce({ response: { data: { message: "boom" } } });

    const { result } = renderHook(() =>
      useSubmitExpense({
        mode: "personal",
        description: "Coffee",
        amount: "100",
        paidBy: "user_123",
        selectedFriends: [],
        includeMe: true,
        splitMode: "equally",
        customAmounts: {},
        prefillImageRef: { current: null },
        setLoading: vi.fn(),
        setSuccessOverlay: vi.fn(),
        onClose: vi.fn(),
        navigate: vi.fn(),
      })
    );

    await act(async () => {
      await result.current.handleSubmit({ preventDefault: vi.fn() });
    });

    expect(toast.error).toHaveBeenCalledWith("boom");
    consoleErrorSpy.mockRestore();
  });

  it("falls back to a generic error when the API rejects with no message", async () => {
    const consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => {}).mockName("consoleErrorSpy");
    api.post.mockRejectedValueOnce({ response: { data: {} } });

    const { result } = renderHook(() =>
      useSubmitExpense({
        mode: "personal",
        description: "Coffee",
        amount: "100",
        paidBy: "user_123",
        selectedFriends: [],
        includeMe: true,
        splitMode: "equally",
        customAmounts: {},
        prefillImageRef: { current: null },
        setLoading: vi.fn(),
        setSuccessOverlay: vi.fn(),
        onClose: vi.fn(),
        navigate: vi.fn(),
      })
    );

    await act(async () => {
      await result.current.handleSubmit({ preventDefault: vi.fn() });
    });

    expect(toast.error).toHaveBeenCalledWith("Failed to add expense");
    consoleErrorSpy.mockRestore();
  });

  it("falls back to a generic error when the API rejects with a plain error", async () => {
    const consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => {}).mockName("consoleErrorSpy");
    api.post.mockRejectedValueOnce(new Error("network down"));

    const { result } = renderHook(() =>
      useSubmitExpense({
        mode: "personal",
        description: "Coffee",
        amount: "100",
        paidBy: "user_123",
        selectedFriends: [],
        includeMe: true,
        splitMode: "equally",
        customAmounts: {},
        prefillImageRef: { current: null },
        setLoading: vi.fn(),
        setSuccessOverlay: vi.fn(),
        onClose: vi.fn(),
        navigate: vi.fn(),
      })
    );

    await act(async () => {
      await result.current.handleSubmit({ preventDefault: vi.fn() });
    });

    expect(toast.error).toHaveBeenCalledWith("Failed to add expense");
    consoleErrorSpy.mockRestore();
  });

  it("shows the success overlay when the API responds with status 200", async () => {
    const mockNavigate = vi.fn();
    const mockSetSuccessOverlay = vi.fn();

    api.post.mockResolvedValueOnce({ status: 200 });

    const { result } = renderHook(() =>
      useSubmitExpense({
        mode: "friends",
        description: "Coffee",
        amount: "100",
        paidBy: "user_123",
        selectedFriends: ["friend_123"],
        includeMe: true,
        splitMode: "equally",
        customAmounts: {},
        prefillImageRef: { current: null },
        setLoading: vi.fn(),
        setSuccessOverlay: mockSetSuccessOverlay,
        onClose: vi.fn(),
        navigate: mockNavigate,
      })
    );

    await act(async () => {
      await result.current.handleSubmit({ preventDefault: vi.fn() });
    });

    expect(mockSetSuccessOverlay).toHaveBeenCalledWith({ amount: 100, description: "Coffee" });
    vi.advanceTimersByTime(2500);
    expect(mockNavigate).toHaveBeenCalledWith("/dashboard");
  });

  it("attaches the image with an octet-stream fallback when the data URL has no mime type", async () => {
    const mockSetSuccessOverlay = vi.fn();
    const mockSetLoading = vi.fn();

    api.post.mockResolvedValueOnce({ status: 201 });

    const { result } = renderHook(() =>
      useSubmitExpense({
        mode: "friends",
        description: "Coffee",
        amount: "100",
        paidBy: "user_123",
        selectedFriends: ["friend_123"],
        includeMe: true,
        splitMode: "equally",
        customAmounts: {},
        // header "data:xyz" has no ";" so the mime regex returns null
        prefillImageRef: { current: "data:xyz,abcd" },
        setLoading: mockSetLoading,
        setSuccessOverlay: mockSetSuccessOverlay,
        onClose: vi.fn(),
        navigate: vi.fn(),
      })
    );

    await act(async () => {
      await result.current.handleSubmit({ preventDefault: vi.fn() });
    });

    expect(mockSetLoading).toHaveBeenCalledWith(true);
    const [, payload, options] = api.post.mock.calls[0];
    expect(payload).toBeInstanceOf(FormData);
    expect(options).toEqual({ headers: { "Content-Type": "multipart/form-data" } });
    const file = payload.get("image");
    expect(file).toBeInstanceOf(File);
    expect(file.type).toBe("application/octet-stream");
  });

  it("builds the involved members list without the user when includeMe is false", async () => {
    api.post.mockResolvedValueOnce({ status: 201 });

    const { result } = renderHook(() =>
      useSubmitExpense({
        mode: "friends",
        description: "Coffee",
        amount: "100",
        paidBy: "user_123",
        selectedFriends: ["friend_123"],
        includeMe: false, // user is the payer, so involvement still passes
        splitMode: "equally",
        customAmounts: {},
        prefillImageRef: { current: null },
        setLoading: vi.fn(),
        setSuccessOverlay: vi.fn(),
        onClose: vi.fn(),
        navigate: vi.fn(),
      })
    );

    await act(async () => {
      await result.current.handleSubmit({ preventDefault: vi.fn() });
    });

    const [, payload] = api.post.mock.calls[0];
    expect(payload.involvedMembers).toEqual(["friend_123"]);
  });

  it("treats empty custom amount values as zero when validating unequal splits", async () => {
    const mockSetLoading = vi.fn();

    const { result } = renderHook(() =>
      useSubmitExpense({
        mode: "friends",
        description: "Coffee",
        amount: "100",
        paidBy: "user_123",
        selectedFriends: ["friend_123", "user_123"],
        includeMe: true,
        splitMode: "unequally",
        customAmounts: { "friend_123": "", user_123: "100" }, // "" coerces to 0
        prefillImageRef: { current: null },
        setLoading: mockSetLoading,
        setSuccessOverlay: vi.fn(),
        onClose: vi.fn(),
        navigate: vi.fn(),
      })
    );

    await act(async () => {
      await result.current.handleSubmit({ preventDefault: vi.fn() });
    });

    // total is 100 (0 + 100) which matches the amount, so the submit proceeds
    expect(api.post).toHaveBeenCalled();
    const [, payload] = api.post.mock.calls[0];
    expect(payload.customAmounts).toEqual({ "friend_123": "", user_123: "100" });
    expect(mockSetLoading).toHaveBeenLastCalledWith(false);
  });

  it("skips the success overlay and navigation when the API responds with an unexpected status", async () => {
    const mockNavigate = vi.fn();
    const mockSetSuccessOverlay = vi.fn();
    const mockOnClose = vi.fn();

    api.post.mockResolvedValueOnce({ status: 204 });

    const { result } = renderHook(() =>
      useSubmitExpense({
        mode: "friends",
        description: "Coffee",
        amount: "100",
        paidBy: "user_123",
        selectedFriends: ["friend_123"],
        includeMe: true,
        splitMode: "equally",
        customAmounts: {},
        prefillImageRef: { current: null },
        setLoading: vi.fn(),
        setSuccessOverlay: mockSetSuccessOverlay,
        onClose: mockOnClose,
        navigate: mockNavigate,
      })
    );

    await act(async () => {
      await result.current.handleSubmit({ preventDefault: vi.fn() });
    });

    expect(api.post).toHaveBeenCalled();
    expect(mockSetSuccessOverlay).not.toHaveBeenCalled();
    vi.advanceTimersByTime(2500);
    expect(mockNavigate).not.toHaveBeenCalled();
    expect(mockOnClose).not.toHaveBeenCalled();
  });

  it("posts to an undefined endpoint when the mode is neither personal nor friends", async () => {
    const mockNavigate = vi.fn();
    const mockSetSuccessOverlay = vi.fn();

    api.post.mockResolvedValueOnce({ status: 201 });

    const { result } = renderHook(() =>
      useSubmitExpense({
        mode: "other",
        description: "Coffee",
        amount: "100",
        paidBy: "user_123",
        selectedFriends: [],
        includeMe: true,
        splitMode: "equally",
        customAmounts: {},
        prefillImageRef: { current: null },
        setLoading: vi.fn(),
        setSuccessOverlay: mockSetSuccessOverlay,
        onClose: vi.fn(),
        navigate: mockNavigate,
      })
    );

    await act(async () => {
      await result.current.handleSubmit({ preventDefault: vi.fn() });
    });

    expect(api.post).toHaveBeenCalledWith(undefined, undefined, undefined);
    expect(mockSetSuccessOverlay).toHaveBeenCalledWith({ amount: 100, description: "Coffee" });
    vi.advanceTimersByTime(2500);
    expect(mockNavigate).toHaveBeenCalledWith("/dashboard");
  });
});