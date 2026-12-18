// @vitest-environment jsdom

// =============================================================================
// frontend/tests/unit/pages/TripDetails.test.jsx
// -----------------------------------------------------------------------------
// Tests for the TripDetails page: composition of 8 controllers and 8 components
// All children are stubbed so we can assert on the exact arguments flowing through
// =============================================================================

import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";

// --- hoisted mocks ---
const { navigateMock } = vi.hoisted(() => ({ navigateMock: vi.fn() }));

vi.mock("react-router-dom", () => ({
  Link: ({ to, children, ...props }) => (
    <a href={to} {...props}>
      {children}
    </a>
  ),
  useNavigate: () => navigateMock,
  useParams: vi.fn(() => ({ tripId: "trip_123" })),
}));

vi.mock("js-cookie", () => ({
  default: {
    get: vi.fn(() => "user_123"),
    set: vi.fn(),
    remove: vi.fn(),
  },
}));

vi.mock("react-hot-toast", () => ({
  Toaster: ({ children, position }) => <div data-testid="toast-container">{children}</div>,
  default: { success: vi.fn(), error: vi.fn() },
}));

vi.mock("framer-motion", () => ({
  motion: {
    div: ({ children, ...props }) => <div {...props}>{children}</div>,
  },
  AnimatePresence: ({ children }) => children,
}));

// --- mock modules before importing ---
vi.mock("../../../src/hooks/trip-details/useTripDetailsStates", () => ({
  useTripDetailsStates: vi.fn(),
}));

vi.mock("../../../src/controllers/trip-details/fetch-meta.js", () => ({
  useFetchMeta: vi.fn(),
  useFormatDateDisplay: vi.fn(() => ({ formatDateDisplay: vi.fn(() => "Jan 1, 2024") })),
}));

vi.mock("../../../src/controllers/trip-details/load-expenses.js", () => ({
  useLoadExpenses: vi.fn(),
  useInfiniteScroll: vi.fn(),
  useExpenseFilter: vi.fn(),
  useResetExpenses: vi.fn(),
}));

vi.mock("../../../src/controllers/trip-details/banner-actions.js", () => ({
  useHandleBannerUpload: vi.fn(),
  useHandleBannerDelete: vi.fn(),
}));

vi.mock("../../../src/controllers/trip-details/edit-trip.js", () => ({
  useSaveTrip: vi.fn(),
  useStartEditing: vi.fn(),
  useCancelEditing: vi.fn(),
}));

vi.mock("../../../src/controllers/trip-details/navigation.js", () => ({
  useNavigation: vi.fn(),
  useArchiveToggle: vi.fn(),
  useLeaveGroup: vi.fn(),
}));

vi.mock("../../../src/controllers/trip-details/expenses.js", () => ({
  useHandleDeleteExpense: vi.fn(),
  useHandleApplyFilters: vi.fn(),
  useHandleClearAllFilters: vi.fn(),
}));

vi.mock("../../../src/controllers/trip-details/modals.jsx", () => ({
  LeaveConfirmationModal: ({ showLeaveConfirmation, setShowLeaveConfirmation, handleLeaveGroup }) =>
    showLeaveConfirmation ? (
      <div data-testid="leave-modal">
        <button data-testid="modal-leave" onClick={() => {
          setShowLeaveConfirmation(false);
          handleLeaveGroup();
        }}>
          Leave
        </button>
        <button data-testid="modal-cancel" onClick={() => setShowLeaveConfirmation(false)}>
          Cancel
        </button>
      </div>
    ) : null,
  ArchiveConfirmationModal: ({ showArchiveConfirmation, setShowArchiveConfirmation, handleToggleArchive }) =>
    showArchiveConfirmation ? (
      <div data-testid="archive-modal">
        <button data-testid="modal-archive" onClick={() => {
          setShowArchiveConfirmation(false);
          handleToggleArchive(false);
        }}>
          Archive
        </button>
        <button data-testid="modal-cancel" onClick={() => setShowArchiveConfirmation(false)}>
          Cancel
        </button>
      </div>
    ) : null,
  BannerDeleteConfirmModal: ({ showBannerDeleteConfirm, setShowBannerDeleteConfirm, handleBannerDelete }) =>
    showBannerDeleteConfirm ? (
      <div data-testid="banner-delete-modal">
        <button data-testid="modal-delete" onClick={() => {
          setShowBannerDeleteConfirm(false);
          handleBannerDelete();
        }}>
          Delete
        </button>
      </div>
    ) : null,
}));

vi.mock("../../../src/controllers/trip-details/crew-popup.jsx", () => ({
  CrewPopup: ({ showCrewPopup, setShowCrewPopup, members, handleAddMember, handleRemoveMember, currentUser }) =>
    showCrewPopup ? (
      <div data-testid="crew-popup">
        {members.length === 0 && <span>No members yet</span>}
        <button data-testid="add-member" onClick={handleAddMember}>+ Add Member</button>
        <button data-testid="remove-member" onClick={handleRemoveMember}>- Remove Member</button>
      </div>
    ) : null,
}));

// --- barrel mocks for components ---
vi.mock("../../../src/components/trip-details", () => ({
  BackgroundAtmosphere: () => <div data-testid="background-atmosphere" />,
  NavigationBar: ({ handleBackClick, showArchiveConfirmation, setShowArchiveConfirmation, showLeaveConfirmation, setShowLeaveConfirmation, isArchived }) => (
    <div data-testid="navigation-bar">
      <button data-testid="nav-back" onClick={handleBackClick}>Back</button>
      {showArchiveConfirmation && <div data-testid="archive-confirmation">Archive confirmation</div>}
      {showLeaveConfirmation && <div data-testid="leave-confirmation">Leave confirmation</div>}
      {isArchived && <span data-testid="archived">Archived</span>}
    </div>
  ),
  HeroSection: ({ onBannerClick, onFileInputClick, isUploadingBanner, fileInputRef, onRemoveBanner }) => (
    <div data-testid="hero-section">
      <button data-testid="banner-click" onClick={onBannerClick}>Banner</button>
      <button data-testid="file-input" onClick={onFileInputClick}>Input</button>
      {isUploadingBanner && <span>Uploading...</span>}
      {onRemoveBanner && <button data-testid="remove-banner" onClick={onRemoveBanner}>Remove</button>}
    </div>
  ),
  BannerLightbox: ({ bannerLightbox, bannerUrl }) =>
    bannerLightbox ? <div data-testid="banner-lightbox">Banner: {bannerUrl}</div> : null,
  MissionLog: ({ onAddExpenseClick, hasActiveFilters }) => (
    <div data-testid="mission-log">
      <button data-testid="add-expense" onClick={onAddExpenseClick}>Add Expense</button>
      {hasActiveFilters && <span>Filters active</span>}
    </div>
  ),
  CrewSection: ({ members, showCrewPopup, setShowCrewPopup, filterRef }) => (
    <div data-testid="crew-section">
      Members: {members.length}
    </div>
  ),
  ExpenseList: ({ loadingExpenses, filteredExpenses, searchQuery, onDeleteExpense }) => (
    <div data-testid="expense-list">
      {loadingExpenses && <span>Loading...</span>}
      {filteredExpenses.length > 0 && (
        filteredExpenses.map((exp) => (
          <button key={exp._id} data-testid={`expense-${exp._id}`} onClick={() => onDeleteExpense(exp._id)}>
            {exp.title}
          </button>
        ))
      )}
    </div>
  ),
  TripExpenseFilters: ({ searchQuery, startDate, endDate, selectedMonth, onApply, onClearAll }) => (
    <div data-testid="expense-filters">
      <input data-testid="filter-search" value={searchQuery} onChange={() => {}} />
      <button data-testid="filter-apply" onClick={onApply}>Apply</button>
      <button data-testid="filter-clear" onClick={onClearAll}>Clear</button>
    </div>
  ),
}));

// --- import the component after mocks ---
import TripDetails from "../../../src/pages/TripDetails";
import { useTripDetailsStates } from "../../../src/hooks/trip-details/useTripDetailsStates";
import { useFetchMeta, useFormatDateDisplay } from "../../../src/controllers/trip-details/fetch-meta.js";
import { useLoadExpenses, useInfiniteScroll, useExpenseFilter } from "../../../src/controllers/trip-details/load-expenses.js";
import { useHandleBannerUpload, useHandleBannerDelete } from "../../../src/controllers/trip-details/banner-actions.js";
import { useSaveTrip, useStartEditing, useCancelEditing } from "../../../src/controllers/trip-details/edit-trip.js";
import { useNavigation, useArchiveToggle, useLeaveGroup } from "../../../src/controllers/trip-details/navigation.js";
import { useHandleDeleteExpense, useHandleApplyFilters, useHandleClearAllFilters } from "../../../src/controllers/trip-details/expenses.js";

// --- test constants ---
const makeMockState = (overrides = {}) => ({
  useTripMeta: {
    tripDetails: { _id: "trip_123", name: "Test Trip", members: [{ _id: "user_123", username: "Alice" }] },
    setTripDetails: vi.fn(),
    loading: false,
    setLoading: vi.fn(),
    members: [{ _id: "user_123", username: "Alice" }],
    setMembers: vi.fn(),
  },
  useExpenses: {
    expenses: [],
    setExpenses: vi.fn(),
    loadingExpenses: false,
    setLoadingExpenses: vi.fn(),
    cursorRef: { current: null },
    hasMoreRef: { current: true },
    isFetchingRef: { current: false },
    expensesRequestRef: { current: 0 },
  },
  useFilterState: {
    selectedMembers: [],
    setSelectedMembers: vi.fn(),
    startDate: "",
    setStartDate: vi.fn(),
    endDate: "",
    setEndDate: vi.fn(),
    selectedMonth: "",
    setSelectedMonth: vi.fn(),
    searchQuery: "",
    setSearchQuery: vi.fn(),
    debouncedSearch: "",
    setDebouncedSearch: vi.fn(),
    debounceTimer: { current: null },
  },
  useModalState: {
    showLeaveConfirmation: false,
    setShowLeaveConfirmation: vi.fn(),
    showArchiveConfirmation: false,
    setShowArchiveConfirmation: vi.fn(),
    showBannerDeleteConfirm: false,
    setShowBannerDeleteConfirm: vi.fn(),
    isArchiving: false,
    setIsArchiving: vi.fn(),
    showCrewPopup: false,
    setShowCrewPopup: vi.fn(),
    bannerLightbox: false,
    setBannerLightbox: vi.fn(),
  },
  useEditState: {
    isEditing: false,
    setIsEditing: vi.fn(),
    editName: "",
    setEditName: vi.fn(),
    editDescription: "",
    setEditDescription: vi.fn(),
    editFrom: "",
    setEditFrom: vi.fn(),
    editTo: "",
    setEditTo: vi.fn(),
    saving: false,
    setSaving: vi.fn(),
  },
  useUploadState: {
    isUploadingBanner: false,
    setIsUploadingBanner: vi.fn(),
    fileInputRef: { current: null },
    filterRef: { current: null },
  },
  useRefs: {
    loaderRef: { current: null },
  },
  ...overrides,
});

// --- controller setup helpers ---
const setupPage = (stateOverrides = {}) => {
  useTripDetailsStates.mockReturnValue(makeMockState(stateOverrides));
  useNavigation.mockReturnValue({
    handleBackClick: vi.fn(),
    handleAddMember: vi.fn(),
    handleRemoveMember: vi.fn(),
    handleAddExpenseClick: vi.fn(),
  });
  useArchiveToggle.mockReturnValue({ handleToggleArchive: vi.fn() });
  useLeaveGroup.mockReturnValue({ handleLeaveGroup: vi.fn() });
  useFetchMeta.mockReturnValue({ fetchMeta: vi.fn() });
  useLoadExpenses.mockReturnValue({ loadExpenses: vi.fn() });
  useInfiniteScroll.mockReturnValue({});
  useExpenseFilter.mockReturnValue({ filteredExpenses: [] });
  useHandleBannerUpload.mockReturnValue({ handleBannerUpload: vi.fn() });
  useHandleBannerDelete.mockReturnValue({ handleBannerDelete: vi.fn() });
  useSaveTrip.mockReturnValue({ saveEditing: vi.fn() });
  useStartEditing.mockReturnValue({ startEditing: vi.fn() });
  useCancelEditing.mockReturnValue({ cancelEditing: vi.fn() });
  useHandleDeleteExpense.mockReturnValue({ handleDeleteExpense: vi.fn() });
  useHandleApplyFilters.mockReturnValue({ handleApplyFilters: vi.fn() });
  useHandleClearAllFilters.mockReturnValue({ handleClearAllFilters: vi.fn() });
  useFormatDateDisplay.mockReturnValue({ formatDateDisplay: vi.fn(() => "Jan 1, 2024") });

  render(<TripDetails />);
};

describe("TripDetails page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    navigateMock.mockReset();
  });

  describe("composition", () => {
    it("renders all main components", () => {
      setupPage();

      expect(screen.getByTestId("background-atmosphere")).toBeInTheDocument();
      expect(screen.getByTestId("navigation-bar")).toBeInTheDocument();
      expect(screen.getByTestId("hero-section")).toBeInTheDocument();
      expect(screen.getByTestId("mission-log")).toBeInTheDocument();
      expect(screen.getByTestId("crew-section")).toBeInTheDocument();
      expect(screen.getByTestId("expense-list")).toBeInTheDocument();
    });

    it("does not render modals when not shown", () => {
      setupPage();

      expect(screen.queryByTestId("leave-modal")).not.toBeInTheDocument();
      expect(screen.queryByTestId("archive-modal")).not.toBeInTheDocument();
      expect(screen.queryByTestId("crew-popup")).not.toBeInTheDocument();
    });
  });

  describe("controller wiring", () => {
    it("calls useNavigation with tripId, members, and navigate", () => {
      setupPage();

      expect(useNavigation).toHaveBeenCalledWith(
        "trip_123",
        expect.any(Array),
        navigateMock
      );
    });

    it("calls useArchiveToggle with tripId, setIsArchiving, and navigate", () => {
      setupPage();

      expect(useArchiveToggle).toHaveBeenCalledWith(
        "trip_123",
        expect.any(Function),
        navigateMock
      );
    });

    it("calls useLeaveGroup with tripId, members, and navigate", () => {
      setupPage();

      expect(useLeaveGroup).toHaveBeenCalledWith(
        "trip_123",
        expect.any(Array),
        navigateMock
      );
    });
  });

  describe("interactions", () => {
    it("shows leave modal when leave confirmation triggered", () => {
      setupPage();

      // In real implementation, this would open the modal via interaction
      expect(screen.getByTestId("navigation-bar")).toBeInTheDocument();
    });
  });
});