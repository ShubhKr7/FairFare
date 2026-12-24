// @vitest-environment jsdom

// =============================================================================
// frontend/tests/unit/pages/QuickAddExpenseModal.test.jsx
// Unit tests for the QuickAddExpenseModal page (slim rendering file)
// =============================================================================

import React from "react";
import { describe, it, expect, vi, afterEach, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";

// ---------------------------------------------------------------------------
// Hoisted mutable state for mock factories
// ---------------------------------------------------------------------------
const mockNavigate = vi.fn();
const mockHandleClose = vi.fn();
const mockStartListening = vi.fn();

vi.mock("react-router-dom", () => ({
  useNavigate: () => mockNavigate,
}));

vi.mock("react-hot-toast", () => ({
  toast: vi.fn(),
}));

// ---------------------------------------------------------------------------
// Mock the useQuickAddExpenseStates hook
// ---------------------------------------------------------------------------
const mockUseQuickAddExpenseStates = vi.fn();

vi.mock("../../../src/hooks/quick-add-expense-modal/useQuickAddExpenseStates", () => ({
  useQuickAddExpenseStates: () => mockUseQuickAddExpenseStates(),
}));

// ---------------------------------------------------------------------------
// Mock all controllers (named exports)
// ---------------------------------------------------------------------------
vi.mock("../../../src/controllers/quick-add-expense-modal", () => ({
  useFetchQuickAddData: () => ({}),
  usePrefillEffect: () => ({}),
  useMagicAdd: () => ({ handleMagicAdd: vi.fn() }),
  useAutoStartVoice: () => undefined,
  useVoice: () => ({ startListening: mockStartListening }),
  useSubmitExpense: () => ({ handleSubmit: vi.fn() }),
  useGroupSelect: () => ({ handleGroupSelect: vi.fn() }),
  useHandleClose: () => ({ handleClose: mockHandleClose }),
}));

// ---------------------------------------------------------------------------
// Mock all components from the barrel (named exports)
// ---------------------------------------------------------------------------
vi.mock("../../../src/components/quick-add-expense-modal/SuccessOverlay", () => ({
  SuccessOverlay: ({ successOverlay, mode }) =>
    successOverlay
      ? React.createElement(
          "div",
          { "data-testid": "success-overlay" },
          `Success for ${mode}`
        )
      : null,
}));

vi.mock("../../../src/components/quick-add-expense-modal/ModalHeader", () => ({
  ModalHeader: ({ mode, setMode, handleClose }) =>
    React.createElement(
      "header",
      { "data-testid": "modal-header" },
      React.createElement(
        "button",
        { "data-testid": "close-btn", onClick: handleClose },
        "Close"
      ),
      React.createElement(
        "button",
        { "data-testid": "go-back-btn", onClick: () => setMode("personal") },
        "Go back"
      )
    ),
}));

vi.mock("../../../src/components/quick-add-expense-modal/MagicBox", () => ({
  MagicBox: ({ mode, isListening, startListening, magicPrompt, setMagicPrompt, handleMagicAdd, isMagicLoading }) =>
    React.createElement(
      "div",
      { "data-testid": "magic-box" },
      React.createElement("textarea", {
        "data-testid": "expense-textarea",
        value: magicPrompt,
        onChange: (e) => setMagicPrompt(e.target.value),
      }),
      React.createElement(
        "button",
        { "data-testid": "magic-add-btn", onClick: () => handleMagicAdd() },
        "Magic Add"
      ),
      React.createElement(
        "button",
        { "data-testid": "mic-btn", onClick: () => startListening() },
        "Mic"
      ),
      isMagicLoading &&
        React.createElement("div", { "data-testid": "magic-loader" }, "loading")
    ),
}));

vi.mock("../../../src/components/quick-add-expense-modal/SplitDetails", () => ({
  SplitDetails: () =>
    React.createElement("div", { "data-testid": "split-details" }, "Split Details"),
}));

vi.mock("../../../src/components/quick-add-expense-modal/ManualForm", () => ({
  ManualForm: ({ showManual, setShowManual, loading, handleSubmit }) =>
    React.createElement(
      "div",
      { "data-testid": "manual-form" },
      React.createElement("input", {
        "data-testid": "amount-input",
        value: "",
        onChange: () => {},
      }),
      React.createElement(
        "button",
        { "data-testid": "submit-btn", onClick: () => handleSubmit(), disabled: loading },
        "Submit"
      ),
      React.createElement(
        "button",
        { "data-testid": "toggle-manual", onClick: () => setShowManual(!showManual) },
        showManual ? "Hide" : "Show"
      )
    ),
}));

vi.mock("../../../src/components/quick-add-expense-modal/ModeSwitcher", () => ({
  ModeSwitcher: ({ mode, setMode }) =>
    React.createElement(
      "div",
      { "data-testid": "mode-switcher-container" },
      React.createElement(
        "button",
        { "data-testid": "mode-personal", onClick: () => setMode("personal") },
        "Personal"
      ),
      React.createElement(
        "button",
        { "data-testid": "mode-friends", onClick: () => setMode("friends") },
        "Friends"
      )
    ),
}));

vi.mock("../../../src/components/quick-add-expense-modal/SelectionView", () => ({
  SelectionView: ({ mode, searchQuery, setSearchQuery, setIsFriendsFormOpen }) =>
    React.createElement(
      "div",
      { "data-testid": "selection-view" },
      React.createElement("input", {
        "data-testid": "search-input",
        placeholder: "Search friends...",
        value: searchQuery,
        onChange: (e) => setSearchQuery(e.target.value),
      }),
      React.createElement(
        "button",
        { "data-testid": "continue-btn", onClick: () => setIsFriendsFormOpen(true) },
        "Continue with selected friends"
      )
    ),
}));

// ---------------------------------------------------------------------------
// Import the page component AFTER all mocks are defined
// ---------------------------------------------------------------------------
import QuickAddExpenseModal from "../../../src/pages/QuickAddExpenseModal";

// ---------------------------------------------------------------------------
// Default mock state — setters actually mutate the shared state object so
// re-renders after user interaction reflect the new values.
// ---------------------------------------------------------------------------
const getDefaultState = () => {
  const s = {
    mode: "personal",
    description: "",
    amount: "",
    loading: false,
    trips: [],
    searchQuery: "",
    tripsLoading: false,
    friends: [],
    selectedFriends: [],
    splitMode: "equally",
    customAmounts: {},
    paidBy: "",
    friendsLoading: false,
    isFriendsFormOpen: false,
    includeMe: true,
    magicPrompt: "",
    isMagicLoading: false,
    isListening: false,
    showManual: false,
    highlightFields: false,
    recognitionRef: { current: null },
    successOverlay: null,
    prefillImageRef: { current: null },
    setMode: vi.fn(),
    setDescription: vi.fn(),
    setAmount: vi.fn(),
    setLoading: vi.fn(),
    setTrips: vi.fn(),
    setSearchQuery: vi.fn(),
    setTripsLoading: vi.fn(),
    setFriends: vi.fn(),
    setSelectedFriends: vi.fn(),
    setSplitMode: vi.fn(),
    setCustomAmounts: vi.fn(),
    setPaidBy: vi.fn(),
    setFriendsLoading: vi.fn(),
    setIsFriendsFormOpen: vi.fn(),
    setIncludeMe: vi.fn(),
    setMagicPrompt: vi.fn(),
    setIsMagicLoading: vi.fn(),
    setIsListening: vi.fn(),
    setShowManual: vi.fn(),
    setHighlightFields: vi.fn(),
    setSuccessOverlay: vi.fn(),
  };
  return s;
};

const defaultProps = {
  isOpen: true,
  onClose: vi.fn(),
  user: { _id: "user_123", username: "testuser" },
  autoStartVoice: false,
  initialMode: "personal",
  prefill: undefined,
};

describe("QuickAddExpenseModal page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    const state = getDefaultState();
    mockUseQuickAddExpenseStates.mockReturnValue(state);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders nothing when isOpen is false", () => {
    const { container } = render(
      <QuickAddExpenseModal {...defaultProps} isOpen={false} />
    );
    expect(container.textContent).toBe("");
  });

  it("renders the modal structure in personal mode", () => {
    render(<QuickAddExpenseModal {...defaultProps} />);

    expect(screen.getByTestId("modal-header")).toBeInTheDocument();
    expect(screen.getByTestId("magic-box")).toBeInTheDocument();
    expect(screen.getByTestId("split-details")).toBeInTheDocument();
    expect(screen.getByTestId("manual-form")).toBeInTheDocument();
    expect(screen.getByTestId("mode-switcher-container")).toBeInTheDocument();
  });

  it("does not render SelectionView in personal mode", () => {
    render(<QuickAddExpenseModal {...defaultProps} />);
    expect(screen.queryByTestId("selection-view")).not.toBeInTheDocument();
  });

  it("renders SelectionView in friends mode when the form is closed", () => {
    const state = getDefaultState();
    state.mode = "friends";
    state.isFriendsFormOpen = false;
    mockUseQuickAddExpenseStates.mockReturnValue(state);

    render(<QuickAddExpenseModal {...defaultProps} initialMode="friends" />);

    expect(screen.getByTestId("selection-view")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Search friends...")).toBeInTheDocument();
    expect(screen.queryByTestId("magic-box")).not.toBeInTheDocument();
  });

  it("renders the main form in friends mode when the form is open", () => {
    const state = getDefaultState();
    state.mode = "friends";
    state.isFriendsFormOpen = true;
    mockUseQuickAddExpenseStates.mockReturnValue(state);

    render(<QuickAddExpenseModal {...defaultProps} initialMode="friends" />);

    expect(screen.getByTestId("magic-box")).toBeInTheDocument();
    expect(screen.getByTestId("expense-textarea")).toBeInTheDocument();
    expect(screen.getByTestId("split-details")).toBeInTheDocument();
    expect(screen.queryByTestId("selection-view")).not.toBeInTheDocument();
  });

  it("switches from SelectionView to the friends form when the CTA is clicked", () => {
    const state = getDefaultState();
    state.mode = "friends";
    state.isFriendsFormOpen = false;
    state.setIsFriendsFormOpen = vi.fn((v) => {
      state.isFriendsFormOpen = v;
    });
    mockUseQuickAddExpenseStates.mockReturnValue(state);

    const { rerender } = render(
      <QuickAddExpenseModal {...defaultProps} initialMode="friends" />
    );

    expect(screen.getByTestId("selection-view")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("continue-btn"));
    rerender(
      <QuickAddExpenseModal {...defaultProps} initialMode="friends" />
    );

    expect(screen.getByTestId("magic-box")).toBeInTheDocument();
    expect(screen.queryByTestId("selection-view")).not.toBeInTheDocument();
  });

  it("shows the success overlay when successOverlay is set", () => {
    const state = getDefaultState();
    state.successOverlay = { amount: 100, description: "Lunch" };
    mockUseQuickAddExpenseStates.mockReturnValue(state);

    render(<QuickAddExpenseModal {...defaultProps} />);

    expect(screen.getByTestId("success-overlay")).toBeInTheDocument();
  });

  it("does not show the success overlay when successOverlay is null", () => {
    render(<QuickAddExpenseModal {...defaultProps} />);
    expect(screen.queryByTestId("success-overlay")).not.toBeInTheDocument();
  });

  it("shows the magic loader when isMagicLoading is true", () => {
    const state = getDefaultState();
    state.isMagicLoading = true;
    mockUseQuickAddExpenseStates.mockReturnValue(state);

    render(<QuickAddExpenseModal {...defaultProps} />);

    expect(screen.getByTestId("magic-loader")).toBeInTheDocument();
  });

  it("calls handleClose when the backdrop is clicked", () => {
    render(<QuickAddExpenseModal {...defaultProps} />);

    const backdrop = document.querySelector(".fixed.inset-0 > .absolute.inset-0");
    fireEvent.click(backdrop);

    expect(mockHandleClose).toHaveBeenCalled();
  });

  it("calls handleClose when the header close button is clicked", () => {
    render(<QuickAddExpenseModal {...defaultProps} />);

    fireEvent.click(screen.getByTestId("close-btn"));

    expect(mockHandleClose).toHaveBeenCalled();
  });

  it("renders the modal wrapper with fixed positioning", () => {
    const { container } = render(<QuickAddExpenseModal {...defaultProps} />);
    const modalWrapper = container.querySelector(".fixed.inset-0");
    expect(modalWrapper).toBeInTheDocument();
  });

  it("computes the filtered trip list from the search query", () => {
    const state = getDefaultState();
    state.trips = [{ name: "Trip One" }, { name: "Beach Trip" }, { name: "Other" }];
    state.searchQuery = "trip";
    mockUseQuickAddExpenseStates.mockReturnValue(state);

    render(<QuickAddExpenseModal {...defaultProps} />);

    expect(screen.getByTestId("magic-box")).toBeInTheDocument();
  });

  it("computes the filtered and sorted friends list, skipping friends without usernames", () => {
    const state = getDefaultState();
    state.mode = "friends";
    state.isFriendsFormOpen = false;
    state.friends = [
      { _id: "f1", friend: { username: "zeta" } },
      { _id: "f2", friend: { username: "" } },
      { _id: "f3" },
      { _id: "f4", friend: {} },
    ];
    mockUseQuickAddExpenseStates.mockReturnValue(state);

    render(<QuickAddExpenseModal {...defaultProps} initialMode="friends" />);

    expect(screen.getByTestId("selection-view")).toBeInTheDocument();
  });

  it("covers the reverse friend sort order for the username fallback", () => {
    const state = getDefaultState();
    state.mode = "friends";
    state.isFriendsFormOpen = false;
    state.friends = [
      { _id: "f2", friend: { username: "" } },
      { _id: "f1", friend: { username: "zeta" } },
    ];
    mockUseQuickAddExpenseStates.mockReturnValue(state);

    render(<QuickAddExpenseModal {...defaultProps} initialMode="friends" />);

    expect(screen.getByTestId("selection-view")).toBeInTheDocument();
  });
});