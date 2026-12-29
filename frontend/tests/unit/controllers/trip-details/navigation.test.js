// @vitest-environment jsdom

// =============================================================================
// frontend/tests/unit/controllers/trip-details/navigation.test.js
// -----------------------------------------------------------------------------
// Unit tests for navigation controllers (useNavigation, useArchiveToggle, useLeaveGroup)
// =============================================================================

import { describe, it, expect, vi, beforeEach } from "vitest";
import { act, renderHook } from "@testing-library/react";

// Mock dependencies before imports
vi.mock("react-router-dom", () => ({
  useNavigate: vi.fn(() => vi.fn()),
  useParams: vi.fn(() => ({ tripId: "trip_123" })),
}));

vi.mock("js-cookie", () => ({
  default: {
    get: vi.fn(),
    set: vi.fn(),
    remove: vi.fn(),
  },
}));

vi.mock("react-hot-toast", () => ({
  default: {
    error: vi.fn(),
    success: vi.fn(),
  },
}));

vi.mock("../../../../src/utils/api", () => ({
  default: {
    put: vi.fn(),
    get: vi.fn(),
    post: vi.fn(),
  },
}));

import { useNavigation, useArchiveToggle, useLeaveGroup } from "../../../../src/controllers/trip-details/navigation";
import { useNavigate } from "react-router-dom";
import Cookies from "js-cookie";
import api from "../../../../src/utils/api";
import toast from "react-hot-toast";

// Mock Cookies methods explicitly after import
vi.mocked(Cookies.get).mockImplementation((key) => (key === "id" ? "user_123" : undefined));

describe("useNavigation controller", () => {
  const mockNavigate = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useNavigate).mockReturnValue(mockNavigate);
    localStorage.clear();
  });

  it("returns all navigation handlers", () => {
    const { result } = renderHook(() =>
      useNavigation("trip_123", [{ _id: "user_1" }], mockNavigate)
    );

    expect(typeof result.current.handleBackClick).toBe("function");
    expect(typeof result.current.handleAddMember).toBe("function");
    expect(typeof result.current.handleRemoveMember).toBe("function");
    expect(typeof result.current.handleAddExpenseClick).toBe("function");
  });

  describe("handleBackClick", () => {
    it("removes localStorage items and navigates to dashboard", () => {
      localStorage.setItem("tripMembers", JSON.stringify([{ _id: "user_1" }]));
      localStorage.setItem("currentGroup", JSON.stringify({ _id: "trip_123" }));

      const { result } = renderHook(() =>
        useNavigation("trip_123", [{ _id: "user_1" }], mockNavigate)
      );

      act(() => {
        result.current.handleBackClick();
      });

      expect(localStorage.getItem("tripMembers")).toBeNull();
      expect(localStorage.getItem("currentGroup")).toBeNull();
      expect(mockNavigate).toHaveBeenCalledWith("/dashboard");
    });
  });

  describe("handleAddMember", () => {
    it("navigates to add-members page with tripId", () => {
      const { result } = renderHook(() =>
        useNavigation("trip_123", [{ _id: "user_1" }], mockNavigate)
      );

      act(() => {
        result.current.handleAddMember();
      });

      expect(mockNavigate).toHaveBeenCalledWith("/add-members/trip_123");
    });
  });

  describe("handleRemoveMember", () => {
    it("shows error when only one member exists", () => {
      const { result } = renderHook(() =>
        useNavigation("trip_123", [{ _id: "user_1" }], mockNavigate)
      );

      act(() => {
        result.current.handleRemoveMember();
      });

      expect(mockNavigate).not.toHaveBeenCalled();
    });

    it("navigates to remove-members page when multiple members exist", () => {
      const { result } = renderHook(() =>
        useNavigation("trip_123", [{ _id: "user_1" }, { _id: "user_2" }], mockNavigate)
      );

      act(() => {
        result.current.handleRemoveMember();
      });

      expect(mockNavigate).toHaveBeenCalledWith("/remove-members/trip_123");
    });
  });

  describe("handleAddExpenseClick", () => {
    it("shows error when only one member exists", async () => {
      const { result } = renderHook(() =>
        useNavigation("trip_123", [{ _id: "user_1" }], mockNavigate)
      );

      await act(async () => {
        result.current.handleAddExpenseClick([{ _id: "user_1" }]);
      });

      expect(mockNavigate).not.toHaveBeenCalled();
    });

    it("navigates to add-expense page with members and tripId", () => {
      const members = [{ _id: "user_1" }, { _id: "user_2" }];
      const { result } = renderHook(() =>
        useNavigation("trip_123", members, mockNavigate)
      );

      act(() => {
        result.current.handleAddExpenseClick(members);
      });

      expect(mockNavigate).toHaveBeenCalledWith("/add-expense", {
        state: { members, propGroupId: "trip_123" },
      });
    });
  });
});

describe("useArchiveToggle controller", () => {
  let mockNavigate;
  let setIsArchiving;

  const mockSetTripDetails = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    mockNavigate = vi.fn();
    setIsArchiving = vi.fn();
  });

  it("returns handleToggleArchive function", () => {
    const { result } = renderHook(() =>
      useArchiveToggle("trip_123", setIsArchiving, mockNavigate)
    );

    expect(typeof result.current.handleToggleArchive).toBe("function");
  });

  describe("archive toggle (archiving a trip)", () => {
    it("archives the group and navigates to dashboard", async () => {
      vi.mocked(api.put).mockResolvedValue({});
      vi.mocked(api.get).mockResolvedValue({ data: { name: "Test Trip" } });

      const { result } = renderHook(() =>
        useArchiveToggle("trip_123", setIsArchiving, mockNavigate)
      );

      await act(async () => {
        await result.current.handleToggleArchive(false, mockSetTripDetails);
      });

      expect(api.put).toHaveBeenCalled();
      expect(mockNavigate).toHaveBeenCalledWith("/dashboard");
    });
  });

  describe("unarchive toggle", () => {
    it("unarchives the group and shows success toast", async () => {
      vi.mocked(api.put).mockResolvedValue({});
      vi.mocked(api.get).mockResolvedValue({ data: { name: "Test Trip" } });

      const { result } = renderHook(() =>
        useArchiveToggle("trip_123", setIsArchiving, mockNavigate)
      );

      await act(async () => {
        await result.current.handleToggleArchive(true, mockSetTripDetails);
      });

      expect(mockSetTripDetails).toHaveBeenCalled();
      expect(mockNavigate).not.toHaveBeenCalled();
    });
  });

  it("handles errors gracefully when archiving fails", async () => {
    vi.mocked(api.put).mockRejectedValue(new Error("Network error"));

    const { result } = renderHook(() =>
      useArchiveToggle("trip_123", setIsArchiving, mockNavigate)
    );

    await act(async () => {
      await result.current.handleToggleArchive(false, mockSetTripDetails);
    });

    expect(setIsArchiving).toHaveBeenCalledWith(false);
  });

  it("handles errors gracefully when unarchiving fails", async () => {
    vi.mocked(api.put).mockRejectedValue(new Error("Network error"));

    const { result } = renderHook(() =>
      useArchiveToggle("trip_123", setIsArchiving, mockNavigate)
    );

    await act(async () => {
      await result.current.handleToggleArchive(true, mockSetTripDetails);
    });

    expect(vi.mocked(toast.error)).toHaveBeenCalledWith("Failed to unarchive group.");
    expect(setIsArchiving).toHaveBeenCalledWith(false);
  });
});

describe("useLeaveGroup controller", () => {
  let mockNavigate;

  beforeEach(() => {
    vi.clearAllMocks();
    mockNavigate = vi.fn();
  });

  it("returns handleLeaveGroup function", () => {
    const { result } = renderHook(() =>
      useLeaveGroup("trip_123", [{ _id: "user_1" }], mockNavigate)
    );

    expect(typeof result.current.handleLeaveGroup).toBe("function");
  });

  it("shows error when user is the only member", async () => {
    const { result } = renderHook(() =>
      useLeaveGroup("trip_123", [{ _id: "user_1" }], mockNavigate)
    );

    await act(async () => {
      await result.current.handleLeaveGroup();
    });

    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it("leaves the group successfully when multiple members exist", async () => {
    vi.mocked(api.post).mockResolvedValue({ status: 200 });

    const { result } = renderHook(() =>
      useLeaveGroup("trip_123", [{ _id: "user_1" }, { _id: "user_2" }], mockNavigate)
    );

    // Set up localStorage with user
    localStorage.setItem("user", JSON.stringify({ _id: "user_123" }));

    await act(async () => {
      await result.current.handleLeaveGroup();
    });

    expect(vi.mocked(api.post)).toHaveBeenCalled();
    expect(mockNavigate).toHaveBeenCalledWith("/dashboard");
  });

  it("skips navigation when the leave response is not 200", async () => {
    vi.mocked(api.post).mockResolvedValue({ status: 204 });

    const { result } = renderHook(() =>
      useLeaveGroup("trip_123", [{ _id: "user_1" }, { _id: "user_2" }], mockNavigate)
    );

    localStorage.setItem("user", JSON.stringify({ _id: "user_123" }));

    await act(async () => {
      await result.current.handleLeaveGroup();
    });

    expect(vi.mocked(toast.error)).toHaveBeenCalledWith("Failed to leave group. Try again.");
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it("handles API errors gracefully", async () => {
    vi.mocked(api.post).mockRejectedValue(new Error("Network error"));

    const { result } = renderHook(() =>
      useLeaveGroup("trip_123", [{ _id: "user_1" }, { _id: "user_2" }], mockNavigate)
    );

    localStorage.setItem("user", JSON.stringify({ _id: "user_123" }));

    await act(async () => {
      await result.current.handleLeaveGroup();
    });
  });
});