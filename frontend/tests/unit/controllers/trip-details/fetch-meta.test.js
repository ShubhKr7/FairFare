// @vitest-environment jsdom

// =============================================================================
// frontend/tests/unit/controllers/trip-details/fetch-meta.test.js
// -----------------------------------------------------------------------------
// Unit tests for fetch-meta controller (useFetchMeta, useFormatDateDisplay)
// =============================================================================

import { describe, it, expect, vi, beforeEach } from "vitest";
import { act, renderHook } from "@testing-library/react";

import { useFetchMeta, useFormatDateDisplay } from "../../../../src/controllers/trip-details/fetch-meta";

// Mock dependencies
vi.mock("../../../../src/utils/api", () => ({
  default: {
    get: vi.fn(),
  },
}));

vi.mock("react-hot-toast", () => ({
  default: {
    error: vi.fn(),
    success: vi.fn(),
  },
}));

import api from "../../../../src/utils/api";

describe("useFetchMeta controller", () => {
  const mockSetTripDetails = vi.fn();
  const mockSetMembers = vi.fn();
  const mockSetLoading = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it("returns fetchMeta function", () => {
    const { result } = renderHook(() =>
      useFetchMeta("trip_123", mockSetTripDetails, mockSetMembers, mockSetLoading)
    );

    expect(typeof result.current.fetchMeta).toBe("function");
  });

  it("sets loading to true at start of fetch", async () => {
    vi.mocked(api.get).mockResolvedValue({
      data: { _id: "trip_123", name: "Test Trip", members: [] },
    });

    const { result } = renderHook(() =>
      useFetchMeta("trip_123", mockSetTripDetails, mockSetMembers, mockSetLoading)
    );

    await act(async () => {
      await result.current.fetchMeta(false);
    });

    expect(mockSetLoading).toHaveBeenCalledWith(true);
    expect(mockSetLoading).toHaveBeenCalledWith(false);
  });

  it("fetches trip details and updates localStorage", async () => {
    const mockTripData = {
      _id: "trip_123",
      name: "Test Trip",
      description: "A test trip",
      members: [
        { _id: "user_1", username: "Alice", profilePhotoUrl: "https://example.com/a.jpg" },
        { _id: "user_2", username: "Bob" },
      ],
    };

    vi.mocked(api.get).mockResolvedValue({ data: mockTripData });

    const { result } = renderHook(() =>
      useFetchMeta("trip_123", mockSetTripDetails, mockSetMembers, mockSetLoading)
    );

    await act(async () => {
      await result.current.fetchMeta(false);
    });

    expect(mockSetTripDetails).toHaveBeenCalledWith(mockTripData);
    expect(localStorage.getItem("currentGroup")).toBe(JSON.stringify(mockTripData));

    const membersFromStorage = JSON.parse(localStorage.getItem("tripMembers"));
    expect(membersFromStorage).toHaveLength(2);
    expect(membersFromStorage[0].username).toBe("Alice");
    expect(membersFromStorage[1].username).toBe("Bob");
  });

  it("handles API errors gracefully", async () => {
    vi.mocked(api.get).mockRejectedValue(new Error("Network error"));

    const { result } = renderHook(() =>
      useFetchMeta("trip_123", mockSetTripDetails, mockSetMembers, mockSetLoading)
    );

    await act(async () => {
      await result.current.fetchMeta(false);
    });

    expect(mockSetLoading).toHaveBeenCalledWith(false);
  });

  it("supports silent mode to skip loading state", async () => {
    vi.mocked(api.get).mockResolvedValue({
      data: { _id: "trip_123", name: "Test Trip", members: [] },
    });

    const { result } = renderHook(() =>
      useFetchMeta("trip_123", mockSetTripDetails, mockSetMembers, mockSetLoading)
    );

    // Wait for initial useEffect to complete, then clear mocks
    await act(async () => {
      await vi.waitFor(() => {
        expect(api.get).toHaveBeenCalled();
      });
    });

    vi.clearAllMocks();

    await act(async () => {
      await result.current.fetchMeta(true);
    });

    expect(mockSetLoading).not.toHaveBeenCalled();
  });
});

describe("useFormatDateDisplay controller", () => {
  it("returns formatDateDisplay function", () => {
    const { result } = renderHook(() => useFormatDateDisplay());

    expect(typeof result.current.formatDateDisplay).toBe("function");
  });

  it("formats valid date correctly", () => {
    const { result } = renderHook(() => useFormatDateDisplay());

    const formatted = result.current.formatDateDisplay("2024-01-15T10:00:00Z");

    expect(formatted).toBeTruthy();
    expect(formatted).toContain("2024");
    expect(formatted).toContain("Jan");
  });

  it("returns null for null input", () => {
    const { result } = renderHook(() => useFormatDateDisplay());

    expect(result.current.formatDateDisplay(null)).toBeNull();
  });

  it("returns null for invalid date string", () => {
    const { result } = renderHook(() => useFormatDateDisplay());

    expect(result.current.formatDateDisplay("invalid-date")).toBeNull();
  });

  it("returns null for empty string", () => {
    const { result } = renderHook(() => useFormatDateDisplay());

    expect(result.current.formatDateDisplay("")).toBeNull();
  });
});