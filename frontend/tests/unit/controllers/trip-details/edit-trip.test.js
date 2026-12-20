// @vitest-environment jsdom

// =============================================================================
// frontend/tests/unit/controllers/trip-details/edit-trip.test.js
// -----------------------------------------------------------------------------
// Unit tests for the trip edit controllers
// =============================================================================

import { describe, it, expect, vi, beforeEach } from "vitest";
import { act, renderHook } from "@testing-library/react";

// Mock api module
vi.mock("../../../../src/utils/api", () => ({
  default: {
    get: vi.fn(),
    put: vi.fn(),
  },
}));

// Import api for access to mocked functions
import api from "../../../../src/utils/api";

// Mock toast
vi.mock("react-hot-toast", () => ({
  default: {
    error: vi.fn(),
    success: vi.fn(),
  },
}));

// Mock localStorage
const localStorageMock = (() => {
  let store = {};
  return {
    getItem: vi.fn((key) => store[key] || null),
    setItem: vi.fn((key, value) => { store[key] = value; }),
    removeItem: vi.fn((key) => { delete store[key]; }),
    clear: vi.fn(() => { store = {}; }),
  };
})();

Object.defineProperty(window, "localStorage", {
  value: localStorageMock,
  writable: true,
  configurable: true,
});

import {
  useSaveTrip,
  useStartEditing,
  useCancelEditing,
} from "../../../../src/controllers/trip-details/edit-trip";

describe("useSaveTrip", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorageMock.clear();
  });

  it("should return an object with saveEditing function", () => {
    const { result } = renderHook(() =>
      useSaveTrip(
        "trip_123",
        "Test Name",
        "Test Description",
        "",
        "",
        vi.fn(),
        vi.fn(),
        vi.fn()
      )
    );
    expect(typeof result.current.saveEditing).toBe("function");
  });

  it("should reject empty trip name", async () => {
    const mockSetSaving = vi.fn();
    const { result } = renderHook(() =>
      useSaveTrip(
        "trip_123",
        "",
        "Test Description",
        "",
        "",
        mockSetSaving,
        vi.fn(),
        vi.fn()
      )
    );

    await act(async () => {
      await result.current.saveEditing();
    });

    expect(mockSetSaving).not.toHaveBeenCalled();
  });

  it("should save trip with dates to localStorage and update tripDetails", async () => {
    const mockRes = { status: 200, data: {} };
    api.put.mockResolvedValueOnce(mockRes);
    // Set up localStorage with user data
    localStorage.setItem("user", JSON.stringify({ _id: "user_1" }));
    localStorage.setItem("currentGroup", JSON.stringify({}));

    const mockSetTripDetails = vi.fn((prev) => prev);
    const mockSetSaving = vi.fn();
    const mockSetIsEditing = vi.fn();

    const { result } = renderHook(() =>
      useSaveTrip(
        "trip_123",
        "Updated Trip",
        "Updated Description",
        "2024-01-15",
        "2024-01-20",
        mockSetSaving,
        mockSetIsEditing,
        mockSetTripDetails
      )
    );

    await act(async () => {
      await result.current.saveEditing();
    });

    expect(mockSetSaving).toHaveBeenCalledWith(true);
    expect(mockSetTripDetails).toHaveBeenCalled();
    const callArgs = mockSetTripDetails.mock.calls[0][0]({});
    expect(callArgs.from).toBe("2024-01-15");
    expect(callArgs.to).toBe("2024-01-20");
    expect(mockSetSaving).toHaveBeenNthCalledWith(2, false); // Finally called with false
  });

  it("should save trip successfully", async () => {
    const mockRes = { status: 200, data: {} };
    api.put.mockResolvedValueOnce(mockRes);
    // Set up localStorage with user data
    localStorage.setItem("user", JSON.stringify({ _id: "user_1" }));
    localStorage.setItem("currentGroup", JSON.stringify({}));

    const mockSetTripDetails = vi.fn((prev) => prev);
    const mockSetSaving = vi.fn();
    const mockSetIsEditing = vi.fn();

    const { result } = renderHook(() =>
      useSaveTrip(
        "trip_123",
        "New Name",
        "New Description",
        "2024-01-01",
        "2024-12-31",
        mockSetSaving,
        mockSetIsEditing,
        mockSetTripDetails
      )
    );

    await act(async () => {
      await result.current.saveEditing();
    });

    expect(mockSetSaving).toHaveBeenCalledWith(true);
    expect(mockSetSaving).toHaveBeenNthCalledWith(2, false); // Finally called with false
  });

  it("saves trip with empty/null dates as null in tripDetails", async () => {
    const mockRes = { status: 200, data: {} };
    api.put.mockResolvedValueOnce(mockRes);
    // Set up localStorage with user data
    localStorage.setItem("user", JSON.stringify({ _id: "user_1" }));
    localStorage.setItem("currentGroup", JSON.stringify({}));

    const mockSetTripDetails = vi.fn((prev) => prev);
    const mockSetSaving = vi.fn();
    const mockSetIsEditing = vi.fn();

    const { result } = renderHook(() =>
      useSaveTrip(
        "trip_123",
        "Updated Trip",
        "Updated Description",
        null,
        null,
        mockSetSaving,
        mockSetIsEditing,
        mockSetTripDetails
      )
    );

    await act(async () => {
      await result.current.saveEditing();
    });

    expect(mockSetSaving).toHaveBeenCalledWith(true);
    expect(mockSetTripDetails).toHaveBeenCalled();
    const callArgs = mockSetTripDetails.mock.calls[0][0]({});
    expect(callArgs.from).toBe(null);
    expect(callArgs.to).toBe(null);
    expect(mockSetSaving).toHaveBeenNthCalledWith(2, false); // Finally called with false
  });

  it("skips state updates when the update response is not 200", async () => {
    api.put.mockResolvedValueOnce({ status: 201, data: {} });
    localStorage.setItem("user", JSON.stringify({ _id: "user_1" }));

    const mockSetTripDetails = vi.fn();
    const mockSetSaving = vi.fn();
    const mockSetIsEditing = vi.fn();

    const { result } = renderHook(() =>
      useSaveTrip(
        "trip_123",
        "New Name",
        "New Description",
        "",
        "",
        mockSetSaving,
        mockSetIsEditing,
        mockSetTripDetails
      )
    );

    await act(async () => {
      await result.current.saveEditing();
    });

    expect(mockSetTripDetails).not.toHaveBeenCalled();
    expect(mockSetIsEditing).not.toHaveBeenCalled();
    expect(mockSetSaving).toHaveBeenCalledWith(false);
  });

  it("should handle save errors gracefully", async () => {
    api.put.mockRejectedValueOnce(new Error("Network error"));
    localStorage.setItem("user", JSON.stringify({ _id: "user_1" }));

    const mockSetSaving = vi.fn();

    const { result } = renderHook(() =>
      useSaveTrip(
        "trip_123",
        "New Name",
        "New Description",
        "",
        "",
        mockSetSaving,
        vi.fn(),
        vi.fn()
      )
    );

    await act(async () => {
      await result.current.saveEditing();
    });

    expect(mockSetSaving).toHaveBeenCalledWith(false);
  });
});

describe("useStartEditing", () => {
  it("should return an object with startEditing function", () => {
    const { result } = renderHook(() =>
      useStartEditing(
        { name: "Test Trip", description: "A test trip", from: "2024-01-01", to: "2024-12-31" },
        vi.fn(),
        vi.fn(),
        vi.fn(),
        vi.fn(),
        vi.fn()
      )
    );
    expect(typeof result.current.startEditing).toBe("function");
  });

  it("should initialize edit state from trip details", async () => {
    const setEditName = vi.fn();
    const setEditDescription = vi.fn();
    const setEditFrom = vi.fn();
    const setEditTo = vi.fn();
    const setIsEditing = vi.fn();

    const { result } = renderHook(() =>
      useStartEditing(
        { name: "Test Trip", description: "A test trip", from: "2024-01-01", to: "2024-12-31" },
        setEditName,
        setEditDescription,
        setEditFrom,
        setEditTo,
        setIsEditing
      )
    );

    await act(async () => {
      await result.current.startEditing();
    });

    expect(setEditName).toHaveBeenCalledWith("Test Trip");
    expect(setEditDescription).toHaveBeenCalledWith("A test trip");
    expect(setEditFrom).toHaveBeenCalled();
    expect(setEditTo).toHaveBeenCalled();
    expect(setIsEditing).toHaveBeenCalledWith(true);
  });

  it("falls back to empty strings when trip details are missing", async () => {
    const setEditName = vi.fn();
    const setEditDescription = vi.fn();
    const setEditFrom = vi.fn();
    const setEditTo = vi.fn();
    const setIsEditing = vi.fn();

    const { result } = renderHook(() =>
      useStartEditing(
        null,
        setEditName,
        setEditDescription,
        setEditFrom,
        setEditTo,
        setIsEditing
      )
    );

    await act(async () => {
      await result.current.startEditing();
    });

    expect(setEditName).toHaveBeenCalledWith("");
    expect(setEditDescription).toHaveBeenCalledWith("");
    expect(setIsEditing).toHaveBeenCalledWith(true);
  });
});

describe("useCancelEditing", () => {
  it("should return an object with cancelEditing function", () => {
    const { result } = renderHook(() => useCancelEditing(vi.fn()));
    expect(typeof result.current.cancelEditing).toBe("function");
  });

  it("should set isEditing to false", async () => {
    const mockSetIsEditing = vi.fn();

    const { result } = renderHook(() => useCancelEditing(mockSetIsEditing));

    await act(async () => {
      await result.current.cancelEditing();
    });

    expect(mockSetIsEditing).toHaveBeenCalledWith(false);
  });
});