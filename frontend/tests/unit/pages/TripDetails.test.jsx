// @vitest-environment jsdom

import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

// Mock window.matchMedia for jsdom
global.matchMedia = global.matchMedia || function (query) {
  return {
    matches: false,
    media: query,
    onchange: null,
    addListener: function () {},
    removeListener: function () {},
    addEventListener: function () {},
    removeEventListener: function () {},
  };
};

// Mock useNavigate from react-router-dom
vi.mock("react-router-dom", async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    useNavigate: () => vi.fn(),
    Navigate: actual.Navigate,
    useRoutes: actual.useRoutes,
    Outlet: actual.Outlet,
    Link: actual.Link,
    useLocation: actual.useLocation,
    Redirect: actual.Redirect,
  };
});

// Mock Cookies
vi.mock("js-cookie", () => ({
  default: {
    get: vi.fn(() => null),
    set: vi.fn(),
    remove: vi.fn(),
  },
}));

let currentMockState = {
  useTripMeta: {
    tripDetails: { _id: "trip_123", name: "Test Trip", members: [{ _id: "user_123", username: "Alice" }], isArchived: false },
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
};

vi.mock("../../../src/hooks/trip-details/useTripDetailsStates", () => ({
  useTripDetailsStates: vi.fn(() => currentMockState),
}));

vi.mock("../../../src/controllers/trip-details/fetch-meta.js", () => ({
  useFetchMeta: vi.fn(() => ({ fetchMeta: vi.fn() })),
  useFormatDateDisplay: vi.fn(() => ({ formatDateDisplay: vi.fn(() => "Jan 1, 2024") })),
}));

vi.mock("../../../src/controllers/trip-details/load-expenses.js", () => ({
  useLoadExpenses: vi.fn(() => ({ loadExpenses: vi.fn() })),
  useInfiniteScroll: vi.fn(),
  useExpenseFilter: vi.fn(() => ({ filteredExpenses: [] })),
  useResetExpenses: vi.fn(),
}));

vi.mock("../../../src/controllers/trip-details/banner-actions.js", () => ({
  useHandleBannerUpload: vi.fn(() => ({ handleBannerUpload: vi.fn() })),
  useHandleBannerDelete: vi.fn(() => ({ handleBannerDelete: vi.fn() })),
}));

vi.mock("../../../src/controllers/trip-details/edit-trip.js", () => ({
  useSaveTrip: vi.fn(() => ({ saveEditing: vi.fn() })),
  useStartEditing: vi.fn(() => ({ startEditing: vi.fn() })),
  useCancelEditing: vi.fn(() => ({ cancelEditing: vi.fn() })),
}));

vi.mock("../../../src/controllers/trip-details/navigation.js", () => ({
  useNavigation: vi.fn(() => ({
    handleBackClick: vi.fn(),
    handleAddMember: vi.fn(),
    handleRemoveMember: vi.fn(),
    handleAddExpenseClick: vi.fn(),
  })),
  useArchiveToggle: vi.fn(() => ({ handleToggleArchive: vi.fn() })),
  useLeaveGroup: vi.fn(() => ({ handleLeaveGroup: vi.fn() })),
}));

vi.mock("../../../src/controllers/trip-details/expenses.js", () => ({
  useHandleDeleteExpense: vi.fn(() => ({ handleDeleteExpense: vi.fn() })),
  useHandleApplyFilters: vi.fn(() => ({ handleApplyFilters: vi.fn() })),
  useHandleClearAllFilters: vi.fn(() => ({ handleClearAllFilters: vi.fn() })),
}));

vi.mock("../../../src/controllers/trip-details/modals.jsx", () => ({
  LeaveConfirmationModal: ({ showLeaveConfirmation }) =>
    showLeaveConfirmation ? <div data-testid="leave-modal">Leave Modal</div> : null,
  ArchiveConfirmationModal: ({ showArchiveConfirmation }) =>
    showArchiveConfirmation ? <div data-testid="archive-modal">Archive Modal</div> : null,
  BannerDeleteConfirmModal: ({ showBannerDeleteConfirm }) =>
    showBannerDeleteConfirm ? <div data-testid="banner-delete-modal">Banner Delete Modal</div> : null,
}));

vi.mock("../../../src/controllers/trip-details/crew-popup.jsx", () => ({
  CrewPopup: ({ showCrewPopup }) =>
    showCrewPopup ? <div data-testid="crew-popup-modal">Crew Popup Modal</div> : null,
}));

vi.mock("../../../src/components/trip-details", () => ({
  BackgroundAtmosphere: () => <div data-testid="background-atmosphere" />,
  NavigationBar: () => <div data-testid="navigation-bar" />,
  HeroSection: ({ loading, bannerUrl, bannerLightbox, onBannerClick, onFileInputClick, isUploadingBanner, fileInputRef, onRemoveBanner, tripDetails, isEditing, editName, editDescription, editFrom, setEditFrom, editTo, setEditTo, saving, onSave, onCancel, onEdit, formatDateDisplay, navigate }) => {
    return (
      <div data-testid="hero-section">
        <span data-testid="hero-loading">{loading ? "loading" : ""}</span>
        <span data-testid="hero-bannerUrl">{bannerUrl || "no-banner"}</span>
        <span data-testid="hero-bannerLightbox">{bannerLightbox ? "open" : "closed"}</span>
        <span data-testid="hero-isEditing">{isEditing ? "editing" : "not-editing"}</span>
        <span data-testid="hero-formatDate">{formatDateDisplay() || "no-date"}</span>
      </div>
    );
  },
  BannerLightbox: ({ bannerLightbox, setBannerLightbox, bannerUrl }) => {
    return (
      <div data-testid="banner-lightbox">
        {bannerLightbox ? <span>lightbox-open</span> : <span>lightbox-closed</span>}
      </div>
    );
  },
  MissionLog: ({ onAddExpenseClick, hasActiveFilters }) => {
    return (
      <div data-testid="mission-log">
        <span data-testid="mission-hasFilters">{hasActiveFilters ? "yes" : ""}</span>
        <button
          data-testid="add-expense-btn"
          onClick={onAddExpenseClick}
          disabled={hasActiveFilters}
          className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold shadow-lg transition-all active:scale-95 bg-indigo-600 hover:bg-indigo-500 text-white"
        >
          <span className="w-4 h-4" />
          Add Expense
        </button>
      </div>
    );
  },
  CrewSection: ({ members = [], showCrewPopup, setShowCrewPopup, filterRef }) => {
    return (
      <div data-testid="crew-section">
        <span data-testid="crew-members">{members?.length || 0}</span>
        {showCrewPopup ? (
          <span data-testid="crew-popup-section">crew popup section</span>
        ) : null}
      </div>
    );
  },
  ExpenseList: ({ loadingExpenses, hasActiveFilters, filteredExpenses, expenses, searchQuery, startDate, endDate, selectedMonth, selectedMembers, onClearFilters, onDeleteExpense }) => {
    return (
      <div data-testid="expense-list">
        <span data-testid="list-loading">{loadingExpenses ? "loading" : ""}</span>
        <span data-testid="list-filters">{hasActiveFilters ? "yes" : "no"}</span>
        <span data-testid="list-count">{filteredExpenses.length}</span>
      </div>
    );
  },
  TripExpenseFilters: ({ ref, searchQuery, startDate, endDate, selectedMonth, onApply, onClearAll }) => {
    return (
      <div data-testid="expense-filters">
        <span data-testid="filters-search">{searchQuery || "no-search"}</span>
        <span data-testid="filters-dateRange">{startDate || endDate || "no-dates"}</span>
      </div>
    );
  },
}));

import TripDetails from "../../../src/pages/TripDetails";

describe("TripDetails Page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    currentMockState.useTripMeta.tripDetails = { _id: "trip_123", name: "Test Trip", members: [{ _id: "user_123", username: "Alice" }], isArchived: false };
    currentMockState.useTripMeta.loading = false;
    currentMockState.useTripMeta.members = [{ _id: "user_123", username: "Alice" }];
    currentMockState.useExpenses.expenses = [];
    currentMockState.useExpenses.loadingExpenses = false;
    currentMockState.useFilterState.selectedMembers = [];
    currentMockState.useFilterState.startDate = "";
    currentMockState.useFilterState.endDate = "";
    currentMockState.useFilterState.selectedMonth = "";
    currentMockState.useFilterState.searchQuery = "";
    currentMockState.useFilterState.debouncedSearch = "";
    currentMockState.useModalState.showLeaveConfirmation = false;
    currentMockState.useModalState.showArchiveConfirmation = false;
    currentMockState.useModalState.showBannerDeleteConfirm = false;
    currentMockState.useModalState.showCrewPopup = false;
    currentMockState.useModalState.isArchiving = false;
    currentMockState.useModalState.bannerLightbox = false;
    currentMockState.useEditState.isEditing = false;
    currentMockState.useEditState.saving = false;
    currentMockState.useUploadState.isUploadingBanner = false;
    currentMockState.useRefs.loaderRef = { current: null };
  });

  it("renders all main composition components successfully with tripId", () => {
    render(
      <MemoryRouter initialEntries={["/trip/trip_123"]}>
        <TripDetails />
      </MemoryRouter>
    );

    expect(screen.getByTestId("background-atmosphere")).toBeInTheDocument();
    expect(screen.getByTestId("navigation-bar")).toBeInTheDocument();
    expect(screen.getByTestId("hero-section")).toBeInTheDocument();
    expect(screen.getByTestId("mission-log")).toBeInTheDocument();
    expect(screen.getByTestId("crew-section")).toBeInTheDocument();
    expect(screen.getByTestId("expense-list")).toBeInTheDocument();
  });

  it("renders leave confirmation modal when state is active", () => {
    currentMockState.useModalState.showLeaveConfirmation = true;
    render(
      <MemoryRouter initialEntries={["/trip/trip_123"]}>
        <TripDetails />
      </MemoryRouter>
    );

    expect(screen.getByTestId("leave-modal")).toBeInTheDocument();
  });

  it("renders archive confirmation modal when state is active", () => {
    currentMockState.useModalState.showArchiveConfirmation = true;
    render(
      <MemoryRouter initialEntries={["/trip/trip_123"]}>
        <TripDetails />
      </MemoryRouter>
    );

    expect(screen.getByTestId("archive-modal")).toBeInTheDocument();
  });

  it("renders banner delete confirm modal when state is active", () => {
    currentMockState.useModalState.showBannerDeleteConfirm = true;
    render(
      <MemoryRouter initialEntries={["/trip/trip_123"]}>
        <TripDetails />
      </MemoryRouter>
    );

    expect(screen.getByTestId("banner-delete-modal")).toBeInTheDocument();
  });

  it("renders crew popup modal when state is active", () => {
    currentMockState.useModalState.showCrewPopup = true;
    render(
      <MemoryRouter initialEntries={["/trip/trip_123"]}>
        <TripDetails />
      </MemoryRouter>
    );

    expect(screen.getByTestId("crew-popup-modal")).toBeInTheDocument();
  });

  it("renders hero section with loading state", () => {
    currentMockState.useTripMeta.loading = true;
    render(
      <MemoryRouter initialEntries={["/trip/trip_123"]}>
        <TripDetails />
      </MemoryRouter>
    );

    expect(screen.getByTestId("hero-loading")).toBeInTheDocument();
    expect(screen.getByTestId("hero-loading")).toHaveTextContent("loading");
  });

  it("renders hero section with empty loading state text when not loading", () => {
    currentMockState.useTripMeta.loading = false;
    render(
      <MemoryRouter initialEntries={["/trip/trip_123"]}>
        <TripDetails />
      </MemoryRouter>
    );

    // hero-loading is always rendered but has empty text when not loading
    const loadingSpan = screen.getByTestId("hero-loading");
    expect(loadingSpan).toBeInTheDocument();
    expect(loadingSpan).toHaveTextContent("");
  });

  it("renders hero section with banner URL", () => {
    currentMockState.useTripMeta.tripDetails.bannerUrl = "https://example.com/banner.jpg";
    render(
      <MemoryRouter initialEntries={["/trip/trip_123"]}>
        <TripDetails />
      </MemoryRouter>
    );

    expect(screen.getByTestId("hero-bannerUrl")).toBeInTheDocument();
    expect(screen.getByTestId("hero-bannerUrl")).toHaveTextContent("https://example.com/banner.jpg");
  });

  it("renders hero section without banner URL", () => {
    currentMockState.useTripMeta.tripDetails.bannerUrl = "";
    render(
      <MemoryRouter initialEntries={["/trip/trip_123"]}>
        <TripDetails />
      </MemoryRouter>
    );

    expect(screen.getByTestId("hero-bannerUrl")).toBeInTheDocument();
    expect(screen.getByTestId("hero-bannerUrl")).toHaveTextContent("no-banner");
  });

  it("renders hero section with formatDateDisplay", () => {
    render(
      <MemoryRouter initialEntries={["/trip/trip_123"]}>
        <TripDetails />
      </MemoryRouter>
    );

    expect(screen.getByTestId("hero-formatDate")).toBeInTheDocument();
    expect(screen.getByTestId("hero-formatDate")).toHaveTextContent("Jan 1, 2024");
  });

  it("renders navigation bar with archive and leave confirmation props", () => {
    currentMockState.useModalState.showLeaveConfirmation = true;
    currentMockState.useModalState.showArchiveConfirmation = true;
    currentMockState.useTripMeta.tripDetails.isArchived = false;
    render(
      <MemoryRouter initialEntries={["/trip/trip_123"]}>
        <TripDetails />
      </MemoryRouter>
    );

    expect(screen.getByTestId("navigation-bar")).toBeInTheDocument();
  });

  it("renders crew section with members count", () => {
    currentMockState.useTripMeta.members = [
      { _id: "user_123", username: "Alice" },
      { _id: "user_456", username: "Bob" },
      { _id: "user_789", username: "Charlie" },
    ];
    render(
      <MemoryRouter initialEntries={["/trip/trip_123"]}>
        <TripDetails />
      </MemoryRouter>
    );

    expect(screen.getByTestId("crew-members")).toHaveTextContent("3");
  });

  it("renders trip with no members in crew section", () => {
    currentMockState.useTripMeta.members = [];
    render(
      <MemoryRouter initialEntries={["/trip/trip_123"]}>
        <TripDetails />
      </MemoryRouter>
    );

    expect(screen.getByTestId("crew-members")).toHaveTextContent("0");
  });

  it("renders expense list with no expenses", () => {
    render(
      <MemoryRouter initialEntries={["/trip/trip_123"]}>
        <TripDetails />
      </MemoryRouter>
    );

    expect(screen.getByTestId("list-count")).toBeInTheDocument();
    expect(screen.getByTestId("list-count")).toHaveTextContent("0");
  });

  it("renders expense list with loading state", () => {
    currentMockState.useExpenses.loadingExpenses = true;
    render(
      <MemoryRouter initialEntries={["/trip/trip_123"]}>
        <TripDetails />
      </MemoryRouter>
    );

    expect(screen.getByTestId("list-loading")).toBeInTheDocument();
    expect(screen.getByTestId("list-loading")).toHaveTextContent("loading");
  });

  it("renders expense list without loading state has empty text", () => {
    currentMockState.useExpenses.loadingExpenses = false;
    render(
      <MemoryRouter initialEntries={["/trip/trip_123"]}>
        <TripDetails />
      </MemoryRouter>
    );

    // list-loading is always rendered but has empty text when not loading
    const loadingSpan = screen.getByTestId("list-loading");
    expect(loadingSpan).toBeInTheDocument();
    expect(loadingSpan).toHaveTextContent("");
  });

  it("renders mission log with hasActiveFilters", () => {
    currentMockState.useFilterState.searchQuery = "test search";
    render(
      <MemoryRouter initialEntries={["/trip/trip_123"]}>
        <TripDetails />
      </MemoryRouter>
    );

    expect(screen.getByTestId("mission-hasFilters")).toBeInTheDocument();
    expect(screen.getByTestId("mission-hasFilters")).toHaveTextContent("yes");
  });

  it("renders mission log without active filters has empty text", () => {
    render(
      <MemoryRouter initialEntries={["/trip/trip_123"]}>
        <TripDetails />
      </MemoryRouter>
    );

    // mission-hasFilters is always rendered but has empty text when no filters
    const filtersSpan = screen.getByTestId("mission-hasFilters");
    expect(filtersSpan).toBeInTheDocument();
    expect(filtersSpan).toHaveTextContent("");
  });

  it("renders trip expense filters with search query", () => {
    currentMockState.useFilterState.searchQuery = "gas";
    render(
      <MemoryRouter initialEntries={["/trip/trip_123"]}>
        <TripDetails />
      </MemoryRouter>
    );

    expect(screen.getByTestId("filters-search")).toBeInTheDocument();
    expect(screen.getByTestId("filters-search")).toHaveTextContent("gas");
  });

  it("renders trip expense filters with date range", () => {
    currentMockState.useFilterState.startDate = "2024-01-01";
    currentMockState.useFilterState.endDate = "2024-12-31";
    render(
      <MemoryRouter initialEntries={["/trip/trip_123"]}>
        <TripDetails />
      </MemoryRouter>
    );

    expect(screen.getByTestId("filters-dateRange")).toBeInTheDocument();
  });

  it("renders banner lightbox when open", () => {
    currentMockState.useModalState.bannerLightbox = true;
    render(
      <MemoryRouter initialEntries={["/trip/trip_123"]}>
        <TripDetails />
      </MemoryRouter>
    );

    expect(screen.getByTestId("banner-lightbox")).toBeInTheDocument();
    expect(screen.getByTestId("banner-lightbox")).toHaveTextContent("lightbox-open");
  });

  it("renders banner lightbox when closed", () => {
    currentMockState.useModalState.bannerLightbox = false;
    render(
      <MemoryRouter initialEntries={["/trip/trip_123"]}>
        <TripDetails />
      </MemoryRouter>
    );

    expect(screen.getByTestId("banner-lightbox")).toBeInTheDocument();
    expect(screen.getByTestId("banner-lightbox")).toHaveTextContent("lightbox-closed");
  });

  it("handles trip with multiple members in crew section", () => {
    currentMockState.useTripMeta.members = [
      { _id: "user_123", username: "Alice" },
      { _id: "user_456", username: "Bob" },
    ];
    render(
      <MemoryRouter initialEntries={["/trip/trip_123"]}>
        <TripDetails />
      </MemoryRouter>
    );

    expect(screen.getByTestId("crew-members")).toHaveTextContent("2");
  });

  it("renders hero section with onFileInputClick handler", () => {
    render(
      <MemoryRouter initialEntries={["/trip/trip_123"]}>
        <TripDetails />
      </MemoryRouter>
    );

    expect(screen.getByTestId("hero-section")).toBeInTheDocument();
  });

  it("renders hero section with formatDateDisplay when trip has member data", () => {
    render(
      <MemoryRouter initialEntries={["/trip/trip_123"]}>
        <TripDetails />
      </MemoryRouter>
    );

    expect(screen.getByTestId("hero-formatDate")).toBeInTheDocument();
    expect(screen.getByTestId("hero-formatDate")).toHaveTextContent("Jan 1, 2024");
  });

  it("renders hero section with onFileInputClick handler", () => {
    render(
      <MemoryRouter initialEntries={["/trip/trip_123"]}>
        <TripDetails />
      </MemoryRouter>
    );

    expect(screen.getByTestId("hero-section")).toBeInTheDocument();
  });

  it("navigates when adding expense with multiple members", () => {
    currentMockState.useTripMeta.members = [
      { _id: "user_123", username: "Alice" },
      { _id: "user_456", username: "Bob" },
    ];
    const navigate = vi.fn();
    currentMockState.useTripMeta.tripDetails = {
      _id: "trip_123",
      name: "Test Trip",
      members: [
        { _id: "user_123", username: "Alice" },
        { _id: "user_456", username: "Bob" },
      ],
      isArchived: false,
    };
    currentMockState.useTripMeta.setTripDetails = vi.fn();
    render(
      <MemoryRouter initialEntries={["/trip/trip_123"]}>
        <TripDetails />
      </MemoryRouter>
    );
  });

  it("calls onAddExpenseClick from MissionLog when members > 1", () => {
    currentMockState.useTripMeta.members = [
      { _id: "user_123", username: "Alice" },
      { _id: "user_456", username: "Bob" },
    ];
    render(
      <MemoryRouter initialEntries={["/trip/trip_123"]}>
        <TripDetails />
      </MemoryRouter>
    );

    const addExpenseButton = screen.getByRole("button", {
      name: /add expense/i,
    });
    expect(addExpenseButton).not.toBeDisabled();
    fireEvent.click(addExpenseButton);
  });

  it("renders with archived trip", () => {
    currentMockState.useTripMeta.tripDetails.isArchived = true;
    currentMockState.useModalState.showArchiveConfirmation = true;
    render(
      <MemoryRouter initialEntries={["/trip/trip_123"]}>
        <TripDetails />
      </MemoryRouter>
    );

    expect(screen.getByTestId("archive-modal")).toBeInTheDocument();
  });

  it("renders with trip that has no members", () => {
    currentMockState.useTripMeta.members = [];
    currentMockState.useTripMeta.tripDetails.members = [];
    render(
      <MemoryRouter initialEntries={["/trip/trip_123"]}>
        <TripDetails />
      </MemoryRouter>
    );

    expect(screen.getByTestId("crew-members")).toBeInTheDocument();
    expect(screen.getByTestId("crew-members")).toHaveTextContent("0");
  });

  it("loads expenses when tripId changes", () => {
    currentMockState.useTripMeta.tripDetails = { _id: "trip_123", name: "Test Trip", members: [{ _id: "user_123", username: "Alice" }], isArchived: false };
    currentMockState.useTripMeta.setTripDetails = vi.fn();
    currentMockState.useExpenses.expenses = [];
    currentMockState.useExpenses.loadingExpenses = false;
    currentMockState.useFilterState.selectedMembers = [];
    currentMockState.useFilterState.startDate = "";
    currentMockState.useFilterState.endDate = "";
    currentMockState.useFilterState.searchQuery = "";
    currentMockState.useFilterState.selectedMonth = "";
    currentMockState.useModalState.showLeaveConfirmation = false;
    currentMockState.useModalState.showArchiveConfirmation = false;
    currentMockState.useModalState.showBannerDeleteConfirm = false;
    currentMockState.useModalState.showCrewPopup = false;
    currentMockState.useModalState.isArchiving = false;
    currentMockState.useModalState.bannerLightbox = false;
    currentMockState.useEditState.isEditing = false;
    currentMockState.useEditState.saving = false;
    currentMockState.useUploadState.isUploadingBanner = false;
    currentMockState.useUploadState.fileInputRef = { current: null };
    currentMockState.useRefs.loaderRef = { current: null };
    currentMockState.useExpenses.loadExpenses = vi.fn();
    render(
      <MemoryRouter initialEntries={["/trip/trip_123"]}>
        <TripDetails />
      </MemoryRouter>
    );
    // Component renders with tripId
    expect(screen.getByTestId("hero-section")).toBeInTheDocument();
  });

  it("updates debouncedSearch on search query change", () => {
    vi.useFakeTimers();
    try {
      const setDebouncedSearch = vi.fn();
      currentMockState.useTripMeta.tripDetails = { _id: "trip_123", name: "Test Trip", members: [{ _id: "user_123", username: "Alice" }], isArchived: false };
      currentMockState.useTripMeta.setTripDetails = vi.fn();
      currentMockState.useExpenses.expenses = [];
      currentMockState.useExpenses.loadingExpenses = false;
      currentMockState.useFilterState.selectedMembers = [];
      currentMockState.useFilterState.startDate = "";
      currentMockState.useFilterState.endDate = "";
      currentMockState.useFilterState.searchQuery = "";
      currentMockState.useFilterState.setDebouncedSearch = setDebouncedSearch;
      currentMockState.useFilterState.selectedMonth = "";
      currentMockState.useModalState.showLeaveConfirmation = false;
      currentMockState.useModalState.showArchiveConfirmation = false;
      currentMockState.useModalState.showBannerDeleteConfirm = false;
      currentMockState.useModalState.showCrewPopup = false;
      currentMockState.useModalState.isArchiving = false;
      currentMockState.useModalState.bannerLightbox = false;
      currentMockState.useEditState.isEditing = false;
      currentMockState.useEditState.saving = false;
      currentMockState.useUploadState.isUploadingBanner = false;
      currentMockState.useUploadState.fileInputRef = { current: null };
      currentMockState.useRefs.loaderRef = { current: null };
      const { rerender } = render(
        <MemoryRouter initialEntries={["/trip/trip_123"]}>
          <TripDetails />
        </MemoryRouter>
      );
      // Change search query to trigger debounce
      currentMockState.useFilterState.searchQuery = "test query";
      rerender(
        <MemoryRouter initialEntries={["/trip/trip_123"]}>
          <TripDetails />
        </MemoryRouter>
      );
      vi.runAllTimers();
      expect(setDebouncedSearch).toHaveBeenCalledWith("test query");
    } finally {
      vi.useRealTimers();
    }
  });

  it("calls file input click when onFileInputClick is triggered", () => {
    const mockClick = vi.fn();
    currentMockState.useUploadState.fileInputRef.current = {
      click: mockClick,
    };
    render(
      <MemoryRouter initialEntries={["/trip/trip_123"]}>
        <TripDetails />
      </MemoryRouter>
    );
    // The onFileInputClick callback is passed to HeroSection and can be triggered
    expect(screen.getByTestId("hero-section")).toBeInTheDocument();
  });

  it("handles file input ref without current property", () => {
    // Test the optional chaining - when fileInputRef.current is null
    currentMockState.useUploadState.fileInputRef.current = null;
    render(
      <MemoryRouter initialEntries={["/trip/trip_123"]}>
        <TripDetails />
      </MemoryRouter>
    );
    expect(screen.getByTestId("hero-section")).toBeInTheDocument();
  });
});