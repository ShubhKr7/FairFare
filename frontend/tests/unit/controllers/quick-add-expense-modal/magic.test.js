// @vitest-environment jsdom

// =============================================================================
// frontend/tests/unit/controllers/quick-add-expense-modal/magic.test.js
// Unit tests for the magic controller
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
    get: vi.fn(),
  },
}));

import { useMagicAdd, useAutoStartVoice } from "../../../../src/controllers/quick-add-expense-modal/magic";
import Cookies from "js-cookie";
import { toast } from "react-hot-toast";
import api from "../../../../src/utils/api";

describe("useMagicAdd controller", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("toasts error when query is empty", () => {
    const setAmount = vi.fn();
    const setDescription = vi.fn();
    const mode = "personal";
    const friends = [];
    const selectedFriends = [];
    const setSelectedFriends = vi.fn();
    const setSplitMode = vi.fn();
    const setPaidBy = vi.fn();
    const setIsFriendsFormOpen = vi.fn();
    const setCustomAmounts = vi.fn();
    const setShowManual = vi.fn();
    const setHighlightFields = vi.fn();
    const setIsMagicLoading = vi.fn();

    const { result } = renderHook(() =>
      useMagicAdd({
        magicPrompt: "",
        setAmount,
        setDescription,
        mode,
        friends,
        selectedFriends,
        setSelectedFriends,
        setSplitMode,
        setPaidBy,
        setIsFriendsFormOpen,
        setCustomAmounts,
        setShowManual,
        setHighlightFields,
        setIsMagicLoading,
      })
    );

    act(() => {
      result.current.handleMagicAdd();
    });

    expect(toast.error).toHaveBeenCalledWith("Tell me what you paid for first!");
  });

  it("applies AI parsed amount when response has amount", async () => {
    const mockSetAmount = vi.fn();
    const mockSetDescription = vi.fn();
    const mockSetPaidBy = vi.fn();
    const mockSetShowManual = vi.fn();
    const mockSetHighlightFields = vi.fn();
    const mockSetIsMagicLoading = vi.fn();

    api.post.mockResolvedValueOnce({ status: 200, data: { amount: 150, title: "Lunch", splitMode: "equally", splitWith: null, splitDetails: null } });

    const { result } = renderHook(() =>
      useMagicAdd({
        magicPrompt: "Coffee 150",
        setAmount: mockSetAmount,
        setDescription: mockSetDescription,
        mode: "personal",
        friends: [],
        selectedFriends: [],
        setSelectedFriends: vi.fn(),
        setSplitMode: vi.fn(),
        setPaidBy: mockSetPaidBy,
        setIsFriendsFormOpen: vi.fn(),
        setCustomAmounts: vi.fn(),
        setShowManual: mockSetShowManual,
        setHighlightFields: mockSetHighlightFields,
        setIsMagicLoading: mockSetIsMagicLoading,
      })
    );

    await act(async () => {
      await result.current.handleMagicAdd();
    });

    expect(mockSetAmount).toHaveBeenCalledWith("150");
    expect(mockSetDescription).toHaveBeenCalledWith("Lunch");
    // setPaidBy is only called in friends mode, not personal mode
    expect(mockSetPaidBy).not.toHaveBeenCalled();
    expect(mockSetShowManual).toHaveBeenCalledWith(true);
    expect(mockSetHighlightFields).toHaveBeenCalledWith(true);
  });

  it("sets split mode when mode is friends and aiSplitMode is provided", async () => {
    const mockSetSplitMode = vi.fn();
    const mockSetIsFriendsFormOpen = vi.fn();
    const mockSetHighlightFields = vi.fn();
    const mockSetShowManual = vi.fn();
    const friends = [{ friend: { _id: "friend_123", username: "alice" } }];

    api.post.mockResolvedValueOnce({ status: 200, data: { amount: 150, title: "Lunch", splitMode: "unequally", splitWith: "ALL", splitDetails: null } });

    const { result } = renderHook(() =>
      useMagicAdd({
        magicPrompt: "test",
        setAmount: vi.fn(),
        setDescription: vi.fn(),
        mode: "friends",
        friends,
        selectedFriends: [],
        setSelectedFriends: vi.fn(),
        setSplitMode: mockSetSplitMode,
        setPaidBy: vi.fn(),
        setIsFriendsFormOpen: mockSetIsFriendsFormOpen,
        setHighlightFields: mockSetHighlightFields,
        setShowManual: mockSetShowManual,
        setIsMagicLoading: vi.fn(),
      })
    );

    await act(async () => {
      await result.current.handleMagicAdd();
    });

    expect(mockSetSplitMode).toHaveBeenCalledWith("unequally");
    expect(mockSetIsFriendsFormOpen).toHaveBeenCalledWith(true);
  });

  it("handles paidBy from AI response in friends mode (current_user)", async () => {
    const mockSetPaidBy = vi.fn();
    const mockSetIsFriendsFormOpen = vi.fn();
    const mockSetHighlightFields = vi.fn();
    const friends = [{ friend: { _id: "friend_456", username: "bob" } }];

    api.post.mockResolvedValueOnce({ status: 200, data: { amount: 150, title: "Lunch", paidBy: "current_user" } });

    const { result } = renderHook(() =>
      useMagicAdd({
        magicPrompt: "test",
        setAmount: vi.fn(),
        setDescription: vi.fn(),
        mode: "friends",
        friends,
        selectedFriends: [],
        setSelectedFriends: vi.fn(),
        setSplitMode: vi.fn(),
        setPaidBy: mockSetPaidBy,
        setIsFriendsFormOpen: mockSetIsFriendsFormOpen,
        setHighlightFields: mockSetHighlightFields,
        setShowManual: vi.fn(),
        setIsMagicLoading: vi.fn(),
      })
    );

    await act(async () => {
      await result.current.handleMagicAdd();
    });

    expect(mockSetPaidBy).toHaveBeenCalledWith("user_123");
  });

  it("handles paidBy from AI response matching a friend username in friends mode", async () => {
    const mockSetPaidBy = vi.fn();
    const mockSetHighlightFields = vi.fn();
    const friends = [{ friend: { _id: "friend_789", username: "charlie" } }];

    api.post.mockResolvedValueOnce({ status: 200, data: { amount: 150, title: "Lunch", paidBy: "charlie" } });

    const { result } = renderHook(() =>
      useMagicAdd({
        magicPrompt: "test",
        setAmount: vi.fn(),
        setDescription: vi.fn(),
        mode: "friends",
        friends,
        selectedFriends: [],
        setSelectedFriends: vi.fn(),
        setSplitMode: vi.fn(),
        setPaidBy: mockSetPaidBy,
        setIsFriendsFormOpen: vi.fn(),
        setHighlightFields: mockSetHighlightFields,
        setShowManual: vi.fn(),
        setIsMagicLoading: vi.fn(),
      })
    );

    await act(async () => {
      await result.current.handleMagicAdd();
    });

    expect(mockSetPaidBy).toHaveBeenCalledWith("friend_789");
  });

  it("opens friends form when aiSplitWith is provided", async () => {
    const mockSetIsFriendsFormOpen = vi.fn();
    const mockSetHighlightFields = vi.fn();
    const friends = [
      { friend: { _id: "friend_123", username: "alice" } },
      { friend: { _id: "friend_456", username: "bob" } },
    ];

    api.post.mockResolvedValueOnce({ status: 200, data: { amount: 150, title: "Lunch", splitMode: "equally", splitWith: "Alice", splitDetails: null } });

    const { result } = renderHook(() =>
      useMagicAdd({
        magicPrompt: "test",
        setAmount: vi.fn(),
        setDescription: vi.fn(),
        mode: "friends",
        friends,
        selectedFriends: [],
        setSelectedFriends: vi.fn(),
        setSplitMode: vi.fn(),
        setPaidBy: vi.fn(),
        setIsFriendsFormOpen: mockSetIsFriendsFormOpen,
        setHighlightFields: mockSetHighlightFields,
        setShowManual: vi.fn(),
        setIsMagicLoading: vi.fn(),
      })
    );

    await act(async () => {
      await result.current.handleMagicAdd();
    });

    expect(mockSetIsFriendsFormOpen).toHaveBeenCalledWith(true);
  });

  it("applies custom amounts from aiSplitDetails", async () => {
    const mockSetCustomAmounts = vi.fn();
    const mockSetSelectedFriends = vi.fn();
    const mockSetIsFriendsFormOpen = vi.fn();
    const mockSetHighlightFields = vi.fn();
    const friends = [
      { friend: { _id: "friend_123", username: "alice" } },
      { friend: { _id: "friend_456", username: "bob" } },
    ];

    api.post.mockResolvedValueOnce({
      status: 200,
      data: {
        amount: 150,
        title: "Lunch",
        splitMode: "unequally",
        splitWith: null,
        splitDetails: [
          { name: "Alice", amount: 100 },
          { name: "Bob", amount: 50 },
        ],
      },
    });

    const { result } = renderHook(() =>
      useMagicAdd({
        magicPrompt: "test",
        setAmount: vi.fn(),
        setDescription: vi.fn(),
        mode: "friends",
        friends,
        selectedFriends: [],
        setSelectedFriends: mockSetSelectedFriends,
        setSplitMode: vi.fn(),
        setPaidBy: vi.fn(),
        setCustomAmounts: mockSetCustomAmounts,
        setIsFriendsFormOpen: mockSetIsFriendsFormOpen,
        setHighlightFields: mockSetHighlightFields,
        setShowManual: vi.fn(),
        setIsMagicLoading: vi.fn(),
      })
    );

    await act(async () => {
      await result.current.handleMagicAdd();
    });

    expect(mockSetCustomAmounts).toHaveBeenCalledWith(
      expect.objectContaining({ friend_123: "100", friend_456: "50" })
    );
  });

  it("shows manual fields when AI applied some fields", async () => {
    const mockSetShowManual = vi.fn();

    api.post.mockResolvedValueOnce({ status: 200, data: { amount: 150, title: "Lunch", splitMode: "equally", splitWith: null, splitDetails: null } });

    const { result } = renderHook(() =>
      useMagicAdd({
        magicPrompt: "test",
        setAmount: vi.fn(),
        setDescription: vi.fn(),
        mode: "personal",
        friends: [],
        selectedFriends: [],
        setSelectedFriends: vi.fn(),
        setSplitMode: vi.fn(),
        setPaidBy: vi.fn(),
        setIsFriendsFormOpen: vi.fn(),
        setCustomAmounts: vi.fn(),
        setShowManual: mockSetShowManual,
        setHighlightFields: vi.fn(),
        setIsMagicLoading: vi.fn(),
      })
    );

    await act(async () => {
      await result.current.handleMagicAdd();
    });

    expect(mockSetShowManual).toHaveBeenCalledWith(true);
  });

  it("toasts success when magic applied", async () => {
    const mockSetShowManual = vi.fn();

    api.post.mockResolvedValueOnce({ status: 200, data: { amount: 150, title: "Lunch", splitMode: "equally", splitWith: null, splitDetails: null } });

    const consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => {}).mockName("consoleErrorSpy");

    const { result } = renderHook(() =>
      useMagicAdd({
        magicPrompt: "test",
        setAmount: vi.fn(),
        setDescription: vi.fn(),
        mode: "personal",
        friends: [],
        selectedFriends: [],
        setSelectedFriends: vi.fn(),
        setSplitMode: vi.fn(),
        setPaidBy: vi.fn(),
        setIsFriendsFormOpen: vi.fn(),
        setCustomAmounts: vi.fn(),
        setShowManual: mockSetShowManual,
        setHighlightFields: vi.fn(),
        setIsMagicLoading: vi.fn(),
      })
    );

    await act(async () => {
      await result.current.handleMagicAdd();
    });

    expect(toast.success).toHaveBeenCalledWith("Magic applied! Fields updated.");
    consoleErrorSpy.mockRestore();
  });

  it("toasts error when AI fails and shows manual fields", async () => {
    const mockSetShowManual = vi.fn();
    const mockSetIsMagicLoading = vi.fn();

    api.post.mockRejectedValueOnce(new Error("AI error"));

    const consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => {}).mockName("consoleErrorSpy");

    const { result } = renderHook(() =>
      useMagicAdd({
        magicPrompt: "test",
        setAmount: vi.fn(),
        setDescription: vi.fn(),
        mode: "personal",
        friends: [],
        selectedFriends: [],
        setSelectedFriends: vi.fn(),
        setSplitMode: vi.fn(),
        setPaidBy: vi.fn(),
        setIsFriendsFormOpen: vi.fn(),
        setCustomAmounts: vi.fn(),
        setShowManual: mockSetShowManual,
        setHighlightFields: vi.fn(),
        setIsMagicLoading: mockSetIsMagicLoading,
      })
    );

    await act(async () => {
      await result.current.handleMagicAdd();
    });

    expect(toast.error).toHaveBeenCalledWith("AI is currently sleepy. Please enter manually.");
    expect(mockSetShowManual).toHaveBeenCalledWith(true);
    consoleErrorSpy.mockRestore();
  });

  it("sets highlightFields true then false after 2000ms", async () => {
    const mockSetHighlightFields = vi.fn();
    const mockSetIsMagicLoading = vi.fn();

    api.post.mockResolvedValueOnce({ status: 200, data: { amount: 150, title: "Lunch", splitMode: "equally", splitWith: null, splitDetails: null } });

    const { result } = renderHook(() =>
      useMagicAdd({
        magicPrompt: "test",
        setAmount: vi.fn(),
        setDescription: vi.fn(),
        mode: "personal",
        friends: [],
        selectedFriends: [],
        setSelectedFriends: vi.fn(),
        setSplitMode: vi.fn(),
        setPaidBy: vi.fn(),
        setIsFriendsFormOpen: vi.fn(),
        setCustomAmounts: vi.fn(),
        setShowManual: vi.fn(),
        setHighlightFields: mockSetHighlightFields,
        setIsMagicLoading: mockSetIsMagicLoading,
      })
    );

    await act(async () => {
      await result.current.handleMagicAdd();
    });

    expect(mockSetHighlightFields).toHaveBeenCalledWith(true);
    // Fast-forward timers
    vi.advanceTimersByTime(2000);
    expect(mockSetHighlightFields).toHaveBeenCalledWith(false);
    expect(mockSetIsMagicLoading).toHaveBeenCalledWith(false);
  });

  it("prefers the passed prompt over magicPrompt", async () => {
    const mockSetAmount = vi.fn();

    api.post.mockResolvedValueOnce({ status: 200, data: { amount: 300, title: "Taxi" } });

    const { result } = renderHook(() =>
      useMagicAdd({
        magicPrompt: "",
        setAmount: mockSetAmount,
        setDescription: vi.fn(),
        mode: "personal",
        friends: [],
        selectedFriends: [],
        setSelectedFriends: vi.fn(),
        setSplitMode: vi.fn(),
        setPaidBy: vi.fn(),
        setIsFriendsFormOpen: vi.fn(),
        setCustomAmounts: vi.fn(),
        setShowManual: vi.fn(),
        setHighlightFields: vi.fn(),
        setIsMagicLoading: vi.fn(),
      })
    );

    await act(async () => {
      await result.current.handleMagicAdd("direct prompt");
    });

    expect(api.post).toHaveBeenCalledWith(
      "/ai/parse-expense",
      expect.objectContaining({ prompt: "direct prompt" })
    );
    expect(mockSetAmount).toHaveBeenCalledWith("300");
  });

  it("skips applying fields when the response status is not 200", async () => {
    const mockSetAmount = vi.fn();
    const mockSetShowManual = vi.fn();

    api.post.mockResolvedValueOnce({ status: 201, data: { amount: 150, title: "Lunch" } });

    const { result } = renderHook(() =>
      useMagicAdd({
        magicPrompt: "test",
        setAmount: mockSetAmount,
        setDescription: vi.fn(),
        mode: "personal",
        friends: [],
        selectedFriends: [],
        setSelectedFriends: vi.fn(),
        setSplitMode: vi.fn(),
        setPaidBy: vi.fn(),
        setIsFriendsFormOpen: vi.fn(),
        setCustomAmounts: vi.fn(),
        setShowManual: mockSetShowManual,
        setHighlightFields: vi.fn(),
        setIsMagicLoading: vi.fn(),
      })
    );

    await act(async () => {
      await result.current.handleMagicAdd();
    });

    expect(mockSetAmount).not.toHaveBeenCalled();
    expect(mockSetShowManual).not.toHaveBeenCalled();
  });

  it("applies nothing but toasts success for an empty personal-mode data payload", async () => {
    const mockSetAmount = vi.fn();
    const mockSetDescription = vi.fn();
    const mockSetShowManual = vi.fn();

    api.post.mockResolvedValueOnce({ status: 200, data: {} });

    const { result } = renderHook(() =>
      useMagicAdd({
        magicPrompt: "test",
        setAmount: mockSetAmount,
        setDescription: mockSetDescription,
        mode: "personal",
        friends: [],
        selectedFriends: [],
        setSelectedFriends: vi.fn(),
        setSplitMode: vi.fn(),
        setPaidBy: vi.fn(),
        setIsFriendsFormOpen: vi.fn(),
        setCustomAmounts: vi.fn(),
        setShowManual: mockSetShowManual,
        setHighlightFields: vi.fn(),
        setIsMagicLoading: vi.fn(),
      })
    );

    await act(async () => {
      await result.current.handleMagicAdd();
    });

    expect(mockSetAmount).not.toHaveBeenCalled();
    expect(mockSetDescription).not.toHaveBeenCalled();
    expect(mockSetShowManual).not.toHaveBeenCalled();
    expect(toast.success).toHaveBeenCalledWith("Magic applied! Fields updated.");
  });

  it("does not open the friends form when friends-mode data has no split info", async () => {
    const mockSetIsFriendsFormOpen = vi.fn();
    const mockSetCustomAmounts = vi.fn();

    api.post.mockResolvedValueOnce({ status: 200, data: { amount: 150, title: "Lunch" } });

    const { result } = renderHook(() =>
      useMagicAdd({
        magicPrompt: "test",
        setAmount: vi.fn(),
        setDescription: vi.fn(),
        mode: "friends",
        friends: [{ friend: { _id: "friend_123", username: "alice" } }],
        selectedFriends: [],
        setSelectedFriends: vi.fn(),
        setSplitMode: vi.fn(),
        setPaidBy: vi.fn(),
        setIsFriendsFormOpen: mockSetIsFriendsFormOpen,
        setCustomAmounts: mockSetCustomAmounts,
        setHighlightFields: vi.fn(),
        setShowManual: vi.fn(),
        setIsMagicLoading: vi.fn(),
      })
    );

    await act(async () => {
      await result.current.handleMagicAdd();
    });

    expect(mockSetIsFriendsFormOpen).not.toHaveBeenCalled();
    expect(mockSetCustomAmounts).not.toHaveBeenCalled();
  });

  it("does not set paidBy when the payer name matches no friend", async () => {
    const mockSetPaidBy = vi.fn();
    const friends = [{ friend: { _id: "friend_123", username: "alice" } }];

    api.post.mockResolvedValueOnce({ status: 200, data: { paidBy: "dave" } });

    const { result } = renderHook(() =>
      useMagicAdd({
        magicPrompt: "test",
        setAmount: vi.fn(),
        setDescription: vi.fn(),
        mode: "friends",
        friends,
        selectedFriends: [],
        setSelectedFriends: vi.fn(),
        setSplitMode: vi.fn(),
        setPaidBy: mockSetPaidBy,
        setIsFriendsFormOpen: vi.fn(),
        setCustomAmounts: vi.fn(),
        setHighlightFields: vi.fn(),
        setShowManual: vi.fn(),
        setIsMagicLoading: vi.fn(),
      })
    );

    await act(async () => {
      await result.current.handleMagicAdd();
    });

    expect(mockSetPaidBy).not.toHaveBeenCalled();
  });

  it("selects every friend when aiSplitWith says everyone", async () => {
    const mockSetSelectedFriends = vi.fn();
    const friends = [
      { friend: { _id: "friend_123", username: "alice" } },
      { friend: { _id: "friend_456", username: "bob" } },
    ];

    api.post.mockResolvedValueOnce({ status: 200, data: { splitWith: "everyone" } });

    const { result } = renderHook(() =>
      useMagicAdd({
        magicPrompt: "test",
        setAmount: vi.fn(),
        setDescription: vi.fn(),
        mode: "friends",
        friends,
        selectedFriends: [],
        setSelectedFriends: mockSetSelectedFriends,
        setSplitMode: vi.fn(),
        setPaidBy: vi.fn(),
        setIsFriendsFormOpen: vi.fn(),
        setCustomAmounts: vi.fn(),
        setHighlightFields: vi.fn(),
        setShowManual: vi.fn(),
        setIsMagicLoading: vi.fn(),
      })
    );

    await act(async () => {
      await result.current.handleMagicAdd();
    });

    expect(mockSetSelectedFriends).toHaveBeenCalledWith(["friend_123", "friend_456"]);
  });

  it("does not duplicate the empty selection when selecting everyone", async () => {
    const mockSetSelectedFriends = vi.fn();
    const friends = [
      { friend: { _id: "friend_123", username: "alice" } },
      { _id: "orphan_1" }, // entry whose friend?._id is undefined
    ];

    api.post.mockResolvedValueOnce({ status: 200, data: { splitWith: "everyone" } });

    const { result } = renderHook(() =>
      useMagicAdd({
        magicPrompt: "test",
        setAmount: vi.fn(),
        setDescription: vi.fn(),
        mode: "friends",
        friends,
        selectedFriends: [],
        setSelectedFriends: mockSetSelectedFriends,
        setSplitMode: vi.fn(),
        setPaidBy: vi.fn(),
        setIsFriendsFormOpen: vi.fn(),
        setCustomAmounts: vi.fn(),
        setHighlightFields: vi.fn(),
        setShowManual: vi.fn(),
        setIsMagicLoading: vi.fn(),
      })
    );

    await act(async () => {
      await result.current.handleMagicAdd();
    });

    expect(mockSetSelectedFriends).toHaveBeenCalledWith(["friend_123", undefined]);
  });

  it("ignores entries without a friend object when matching splitWith names", async () => {
    const mockSetSelectedFriends = vi.fn();
    const friends = [
      { friend: { _id: "friend_123", username: "alice" } },
      { _id: "orphan_1" }, // entry lacking .friend
    ];

    api.post.mockResolvedValueOnce({ status: 200, data: { splitWith: ["alice"] } });

    const { result } = renderHook(() =>
      useMagicAdd({
        magicPrompt: "test",
        setAmount: vi.fn(),
        setDescription: vi.fn(),
        mode: "friends",
        friends,
        selectedFriends: [],
        setSelectedFriends: mockSetSelectedFriends,
        setSplitMode: vi.fn(),
        setPaidBy: vi.fn(),
        setIsFriendsFormOpen: vi.fn(),
        setCustomAmounts: vi.fn(),
        setHighlightFields: vi.fn(),
        setShowManual: vi.fn(),
        setIsMagicLoading: vi.fn(),
      })
    );

    await act(async () => {
      await result.current.handleMagicAdd();
    });

    expect(mockSetSelectedFriends).toHaveBeenCalledWith(["friend_123"]);
  });

  it("adds no custom amounts when a split detail name matches no friend", async () => {
    const mockSetCustomAmounts = vi.fn();
    const mockSetSelectedFriends = vi.fn();
    const friends = [{ friend: { _id: "friend_123", username: "alice" } }];

    api.post.mockResolvedValueOnce({ status: 200, data: { splitDetails: [{ name: "ghost", amount: 50 }] } });

    const { result } = renderHook(() =>
      useMagicAdd({
        magicPrompt: "test",
        setAmount: vi.fn(),
        setDescription: vi.fn(),
        mode: "friends",
        friends,
        selectedFriends: [],
        setSelectedFriends: mockSetSelectedFriends,
        setSplitMode: vi.fn(),
        setPaidBy: vi.fn(),
        setIsFriendsFormOpen: vi.fn(),
        setCustomAmounts: mockSetCustomAmounts,
        setHighlightFields: vi.fn(),
        setShowManual: vi.fn(),
        setIsMagicLoading: vi.fn(),
      })
    );

    await act(async () => {
      await result.current.handleMagicAdd();
    });

    expect(mockSetCustomAmounts).toHaveBeenCalledWith({});
    expect(mockSetSelectedFriends).toHaveBeenCalledWith([]);
  });

  it("does not duplicate already-selected friends in aiSplitDetails", async () => {
    const mockSetCustomAmounts = vi.fn();
    const mockSetSelectedFriends = vi.fn();
    const friends = [{ friend: { _id: "friend_123", username: "alice" } }];

    api.post.mockResolvedValueOnce({ status: 200, data: { splitDetails: [{ name: "alice", amount: 100 }] } });

    const { result } = renderHook(() =>
      useMagicAdd({
        magicPrompt: "test",
        setAmount: vi.fn(),
        setDescription: vi.fn(),
        mode: "friends",
        friends,
        selectedFriends: ["friend_123"],
        setSelectedFriends: mockSetSelectedFriends,
        setSplitMode: vi.fn(),
        setPaidBy: vi.fn(),
        setIsFriendsFormOpen: vi.fn(),
        setCustomAmounts: mockSetCustomAmounts,
        setHighlightFields: vi.fn(),
        setShowManual: vi.fn(),
        setIsMagicLoading: vi.fn(),
      })
    );

    await act(async () => {
      await result.current.handleMagicAdd();
    });

    expect(mockSetCustomAmounts).toHaveBeenCalledWith({ friend_123: "100" });
    // friend_123 was already selected — it must not be appended a second time
    expect(mockSetSelectedFriends).toHaveBeenCalledWith(["friend_123"]);
  });
});

describe("useAutoStartVoice controller", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("starts listening 500ms after open when autoStartVoice is requested and not already listening", () => {
    const startListening = vi.fn();

    renderHook(() =>
      useAutoStartVoice({ autoStartVoice: true, isOpen: true, isListening: false, startListening })
    );

    expect(startListening).not.toHaveBeenCalled();
    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(startListening).toHaveBeenCalledTimes(1);
  });

  it("does not start listening when autoStartVoice is false", () => {
    const startListening = vi.fn();

    renderHook(() =>
      useAutoStartVoice({ autoStartVoice: false, isOpen: true, isListening: false, startListening })
    );

    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(startListening).not.toHaveBeenCalled();
  });

  it("does not start listening when the modal is closed", () => {
    const startListening = vi.fn();

    renderHook(() =>
      useAutoStartVoice({ autoStartVoice: true, isOpen: false, isListening: false, startListening })
    );

    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(startListening).not.toHaveBeenCalled();
  });

  it("does not start listening when already listening", () => {
    const startListening = vi.fn();

    renderHook(() =>
      useAutoStartVoice({ autoStartVoice: true, isOpen: true, isListening: true, startListening })
    );

    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(startListening).not.toHaveBeenCalled();
  });
});