// @vitest-environment jsdom

// =============================================================================
// frontend/tests/unit/controllers/trip-details/edit-trip.test.js
// -----------------------------------------------------------------------------
// Unit tests for the trip edit controllers
// =============================================================================

import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock api module
vi.mock("../../../../src/utils/api", () => ({
  default: {
    get: vi.fn(),
    put: vi.fn(),
  },
}));

// Import api for access to mocked functions
import api from "../../../../src/utils/api";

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

global.localStorage = localStorageMock;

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
    const { saveEditing } = useSaveTrip(
      "trip_123",
      "Test Name",
      "Test Description",
      "",
      "",
      vi.fn(),
      vi.fn(),
      vi.fn()
    );
    expect(typeof saveEditing).toBe("function");
  });

  it("should reject empty trip name", async () => {
    const mockSetSaving = vi.fn();
    const { saveEditing } = useSaveTrip(
      "trip_123",
      "",
      "Test Description",
      "",
      "",
      mockSetSaving,
      vi.fn(),
      vi.fn()
    );

    await saveEditing();

    expect(mockSetSaving).not.toHaveBeenCalled();
  });

  it("should save trip successfully", async () => {
    const mockRes = { status: 200, data: {} };
    api.put.mockResolvedValueOnce(mockRes);
    localStorageMock.setItem("token", JSON.stringify({ _id: "user_1" }));
    localStorageMock.store = { token: JSON.stringify({ _id: "user_1" }) };

    const mockSetTripDetails = vi.fn();
    const mockSetSaving = vi.fn();
    const mockSetIsEditing = vi.fn();

    const { saveEditing } = useSaveTrip(
      "trip_123",
      "New Name",
      "New Description",
      "2024-01-01",
      "2024-12-31",
      mockSetSaving,
      mockSetIsEditing,
      mockSetTripDetails
    );

    await saveEditing();

    expect(mockSetSaving).toHaveBeenCalledWith(true);
    expect(mockSetTripDetails).toHaveBeenCalled();
    expect(mockSetIsEditing).toHaveBeenCalledWith(false);
  });

  it("should handle save errors gracefully", async () => {
    api.put.mockRejectedValueOnce(new Error("Network error"));
    localStorageMock.store = { token: JSON.stringify({ _id: "user_1" }) };

    const mockSetSaving = vi.fn();

    const { saveEditing } = useSaveTrip(
      "trip_123",
      "New Name",
      "New Description",
      "",
      "",
      mockSetSaving,
      vi.fn(),
      vi.fn()
    );

    await saveEditing();

    expect(mockSetSaving).toHaveBeenCalledWith(false);
  });
});

describe("useStartEditing", () => {
  it("should return an object with startEditing function", () => {
    const { startEditing } = useStartEditing(
      { name: "Test Trip", description: "A test trip", from: "2024-01-01", to: "2024-12-31" },
      vi.fn(),
      vi.fn(),
      vi.fn(),
      vi.fn(),
      vi.fn()
    );
    expect(typeof startEditing).toBe("function");
  });

  it("should initialize edit state from trip details", async () => {
    const setEditName = vi.fn();
    const setEditDescription = vi.fn();
    const setEditFrom = vi.fn();
    const setEditTo = vi.fn();
    const setIsEditing = vi.fn();

    await useStartEditing(
      { name: "Test Trip", description: "A test trip", from: "2024-01-01", to: "2024-12-31" },
      setEditName,
      setEditDescription,
      setEditFrom,
      setEditTo,
      setIsEditing
    )();

    expect(setEditName).toHaveBeenCalledWith("Test Trip");
    expect(setEditDescription).toHaveBeenCalledWith("A test trip");
    expect(setEditFrom).toHaveBeenCalled();
    expect(setEditTo).toHaveBeenCalled();
    expect(setIsEditing).toHaveBeenCalledWith(true);
  });
});

describe("useCancelEditing", () => {
  it("should return an object with cancelEditing function", () => {
    const { cancelEditing } = useCancelEditing(vi.fn());
    expect(typeof cancelEditing).toBe("function");
  });

  it("should set isEditing to false", async () => {
    const mockSetIsEditing = vi.fn();

    await useCancelEditing(mockSetIsEditing)();

    expect(mockSetIsEditing).toHaveBeenCalledWith(false);
  });
});