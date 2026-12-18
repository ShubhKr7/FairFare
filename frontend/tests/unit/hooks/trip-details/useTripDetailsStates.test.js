// @vitest-environment jsdom

// =============================================================================
// frontend/tests/unit/hooks/trip-details/useTripDetailsStates.test.js
// -----------------------------------------------------------------------------
// Unit tests for the useTripDetailsStates hook
// =============================================================================

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { act, renderHook } from "@testing-library/react";

// Mock js-cookie for Cookie.get("id")
vi.mock("js-cookie", () => ({
  default: {
    get: vi.fn((key) => (key === "id" ? "user_123" : undefined)),
    set: vi.fn(),
    remove: vi.fn(),
  },
}));

// Import after mocks are set up
import { useTripDetailsStates } from "../../../../src/hooks/trip-details/useTripDetailsStates";

describe("useTripDetailsStates hook", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it("returns all state slices", () => {
    const { result } = renderHook(() => useTripDetailsStates());

    // Check all slices exist
    expect(result.current.useTripMeta).toBeDefined();
    expect(result.current.useExpenses).toBeDefined();
    expect(result.current.useFilterState).toBeDefined();
    expect(result.current.useModalState).toBeDefined();
    expect(result.current.useEditState).toBeDefined();
    expect(result.current.useUploadState).toBeDefined();
    expect(result.current.useRefs).toBeDefined();
  });

  describe("useTripMeta", () => {
    it("initializes with empty tripDetails and default state", () => {
      const { result } = renderHook(() => useTripDetailsStates());

      expect(result.current.useTripMeta.tripDetails).toBeNull();
      expect(result.current.useTripMeta.loading).toBe(true);
      expect(result.current.useTripMeta.members).toEqual([]);
    });

    it("provides setters for trip meta state", () => {
      const { result } = renderHook(() => useTripDetailsStates());

      act(() => {
        result.current.useTripMeta.setTripDetails({ name: "Test Trip" });
        result.current.useTripMeta.setLoading(false);
        result.current.useTripMeta.setMembers([{ _id: "user_1", username: "Alice" }]);
      });

      expect(result.current.useTripMeta.tripDetails).toEqual({ name: "Test Trip" });
      expect(result.current.useTripMeta.loading).toBe(false);
      expect(result.current.useTripMeta.members).toEqual([{ _id: "user_1", username: "Alice" }]);
    });
  });

  describe("useExpenses", () => {
    it("initializes with empty expenses and default refs", () => {
      const { result } = renderHook(() => useTripDetailsStates());

      expect(result.current.useExpenses.expenses).toEqual([]);
      expect(result.current.useExpenses.loadingExpenses).toBe(false);
      expect(result.current.useExpenses.cursorRef.current).toBeNull();
      expect(result.current.useExpenses.hasMoreRef.current).toBe(true);
      expect(result.current.useExpenses.isFetchingRef.current).toBe(false);
      expect(result.current.useExpenses.expensesRequestRef.current).toBe(0);
    });

    it("provides setters for expenses state", () => {
      const { result } = renderHook(() => useTripDetailsStates());

      act(() => {
        result.current.useExpenses.setExpenses([
          { _id: "exp_1", title: "Lunch", amount: 100 },
        ]);
        result.current.useExpenses.cursorRef.current = "cursor_123";
        result.current.useExpenses.setLoadingExpenses(true);
      });

      expect(result.current.useExpenses.expenses).toHaveLength(1);
      expect(result.current.useExpenses.loadingExpenses).toBe(true);
      expect(result.current.useExpenses.cursorRef.current).toBe("cursor_123");
    });
  });

  describe("useFilterState", () => {
    it("initializes with empty filters", () => {
      const { result } = renderHook(() => useTripDetailsStates());

      expect(result.current.useFilterState.selectedMembers).toEqual([]);
      expect(result.current.useFilterState.startDate).toBe("");
      expect(result.current.useFilterState.endDate).toBe("");
      expect(result.current.useFilterState.selectedMonth).toBe("");
      expect(result.current.useFilterState.searchQuery).toBe("");
      expect(result.current.useFilterState.debouncedSearch).toBe("");
      expect(result.current.useFilterState.debounceTimer.current).toBeNull();
    });

    it("provides setters for filter state", () => {
      const { result } = renderHook(() => useTripDetailsStates());

      act(() => {
        result.current.useFilterState.setSelectedMembers([{ _id: "user_1" }]);
        result.current.useFilterState.setStartDate("2024-01-01");
        result.current.useFilterState.setEndDate("2024-01-31");
        result.current.useFilterState.setSelectedMonth("2024-01");
        result.current.useFilterState.setSearchQuery("coffee");
      });

      expect(result.current.useFilterState.selectedMembers).toEqual([{ _id: "user_1" }]);
      expect(result.current.useFilterState.startDate).toBe("2024-01-01");
      expect(result.current.useFilterState.endDate).toBe("2024-01-31");
      expect(result.current.useFilterState.selectedMonth).toBe("2024-01");
      expect(result.current.useFilterState.searchQuery).toBe("coffee");
    });
  });

  describe("useModalState", () => {
    it("initializes all modal states correctly", () => {
      const { result } = renderHook(() => useTripDetailsStates());

      const modalState = result.current.useModalState;
      expect(modalState.showLeaveConfirmation).toBe(false);
      expect(modalState.showArchiveConfirmation).toBe(false);
      expect(modalState.showBannerDeleteConfirm).toBe(false);
      expect(modalState.isArchiving).toBe(false);
      expect(modalState.showCrewPopup).toBe(false);
      expect(modalState.bannerLightbox).toBe(false);
    });

    it("provides setters for modal state", () => {
      const { result } = renderHook(() => useTripDetailsStates());

      act(() => {
        result.current.useModalState.setShowLeaveConfirmation(true);
        result.current.useModalState.setShowArchiveConfirmation(true);
        result.current.useModalState.setIsArchiving(true);
        result.current.useModalState.setShowCrewPopup(true);
        result.current.useModalState.setBannerLightbox(true);
      });

      expect(result.current.useModalState.showLeaveConfirmation).toBe(true);
      expect(result.current.useModalState.showArchiveConfirmation).toBe(true);
      expect(result.current.useModalState.isArchiving).toBe(true);
      expect(result.current.useModalState.showCrewPopup).toBe(true);
      expect(result.current.useModalState.bannerLightbox).toBe(true);
    });
  });

  describe("useEditState", () => {
    it("initializes with default edit state", () => {
      const { result } = renderHook(() => useTripDetailsStates());

      const editState = result.current.useEditState;
      expect(editState.isEditing).toBe(false);
      expect(editState.editName).toBe("");
      expect(editState.editDescription).toBe("");
      expect(editState.editFrom).toBe("");
      expect(editState.editTo).toBe("");
      expect(editState.saving).toBe(false);
    });

    it("provides setters for edit state", () => {
      const { result } = renderHook(() => useTripDetailsStates());

      act(() => {
        result.current.useEditState.setIsEditing(true);
        result.current.useEditState.setEditName("New Name");
        result.current.useEditState.setEditDescription("New Description");
        result.current.useEditState.setEditFrom("2024-01-01");
        result.current.useEditState.setEditTo("2024-01-31");
        result.current.useEditState.setSaving(true);
      });

      expect(result.current.useEditState.isEditing).toBe(true);
      expect(result.current.useEditState.editName).toBe("New Name");
      expect(result.current.useEditState.editDescription).toBe("New Description");
      expect(result.current.useEditState.editFrom).toBe("2024-01-01");
      expect(result.current.useEditState.editTo).toBe("2024-01-31");
      expect(result.current.useEditState.saving).toBe(true);
    });
  });

  describe("useUploadState", () => {
    it("initializes with default upload state", () => {
      const { result } = renderHook(() => useTripDetailsStates());

      const uploadState = result.current.useUploadState;
      expect(uploadState.isUploadingBanner).toBe(false);
      expect(uploadState.fileInputRef.current).toBeNull();
      expect(uploadState.filterRef.current).toBeNull();
    });

    it("provides setters for upload state", () => {
      const { result } = renderHook(() => useTripDetailsStates());

      act(() => {
        result.current.useUploadState.setIsUploadingBanner(true);
      });

      expect(result.current.useUploadState.isUploadingBanner).toBe(true);
    });
  });

  describe("useRefs", () => {
    it("provides loaderRef object", () => {
      const { result } = renderHook(() => useTripDetailsStates());

      expect(result.current.useRefs.loaderRef).toBeDefined();
      expect(result.current.useRefs.loaderRef.current).toBeNull();
    });
  });
});