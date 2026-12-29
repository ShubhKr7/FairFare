// =============================================================================
// frontend/tests/unit/components/transaction-history/Header.test.jsx
// -----------------------------------------------------------------------------
// Unit/Integration tests for the Header component
// =============================================================================

// @vitest-environment jsdom

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import React from "react";
import { render, screen, fireEvent, waitFor, cleanup } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";

// Stub react-router-dom
vi.mock("react-router-dom", () => ({
  Link: ({ children, to, ...rest }) => React.createElement("a", { href: to, "data-testid": "link", ...rest }, children),
  useNavigate: () => vi.fn(),
}));

// Stub js-cookie
vi.mock("js-cookie", () => ({
  default: {
    get: vi.fn(),
    set: vi.fn(),
    remove: vi.fn(),
  },
}));

import { Header } from "../../../../src/components/transaction-history/Header";

describe("Header component", () => {
  const mockProps = {
    friendName: {
      _id: "friend_123",
      username: "alice",
      profilePhotoUrl: "https://example.com/photo.jpg",
    },
    loading: false,
    getActivityText: vi.fn(() => "Active"),
    confirmSendReminder: vi.fn(),
    confirmSettle: vi.fn(),
    openTxMenu: vi.fn(),
    setOpenMenuTxId: vi.fn(),
    setViewTx: vi.fn(),
    setDeleteConfirm: vi.fn(),
    handleShareTransaction: vi.fn(),
    storedUser: { _id: "user_123", username: "bob" },
    userId: "user_123",
    handleEditGroupExpense: vi.fn(),
    handleDeleteGroupExpense: vi.fn(),
    handleShareTransactionLocal: vi.fn(),
    handleDeleteLocal: vi.fn(),
    openMenuTxId: null,
    menuOpenUp: false,
    isMobile: false,
    navigate: vi.fn(),
    onOpenFilters: vi.fn(),
    onCloseFilters: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  const renderHeader = (props = {}) => {
    return render(
      React.createElement(Header, { ...mockProps, ...props })
    );
  };

  it("renders friend name and avatar", () => {
    renderHeader();

    expect(screen.getByText("alice")).toBeInTheDocument();
    expect(screen.getByAltText("User")).toHaveAttribute("src", "https://example.com/photo.jpg");
  });

  it("renders activity status as Active", () => {
    mockProps.getActivityText.mockReturnValue("Active");
    renderHeader();

    expect(screen.getByText("Active")).toBeInTheDocument();
    // Should have emerald color for active
    const activityText = screen.getByText("Active");
    expect(activityText).toHaveClass("text-emerald-400");
  });

  it("renders activity status as Inactive", () => {
    mockProps.getActivityText.mockReturnValue("Inactive");
    renderHeader();

    expect(screen.getByText("Inactive")).toBeInTheDocument();
    // Should have zinc color for inactive
    const activityText = screen.getByText("Inactive");
    expect(activityText).toHaveClass("text-zinc-500");
  });

  it("shows loading state when loading is true", () => {
    renderHeader({ loading: true });

    expect(screen.getByText("SYNCING...")).toBeInTheDocument();
  });

  it("renders back button", () => {
    renderHeader();

    // Back button is the first button in the header (before the friend info)
    const buttons = screen.getAllByRole("button");
    expect(buttons.length).toBeGreaterThanOrEqual(1);
    // The back button doesn't have aria-label, it's the first SVG button
  });

  it("opens menu when three-dot button is clicked", () => {
    renderHeader();

    const menuButton = screen.getByLabelText("More options");
    fireEvent.click(menuButton);

    expect(screen.getByText("Filter")).toBeInTheDocument();
    expect(screen.getByText("Send Reminder")).toBeInTheDocument();
    expect(screen.getByText("Settle Up")).toBeInTheDocument();
  });

  it("closes menu when clicking outside", () => {
    renderHeader();

    const menuButton = screen.getByLabelText("More options");
    fireEvent.click(menuButton);

    expect(screen.getByText("Filter")).toBeInTheDocument();

    // Click outside - the component listens for mousedown on document
    fireEvent.mouseDown(document.documentElement);

    expect(screen.queryByText("Filter")).not.toBeInTheDocument();
  });

  it("calls onOpenFilters when Filter menu item is clicked", () => {
    renderHeader();

    const menuButton = screen.getByLabelText("More options");
    fireEvent.click(menuButton);

    fireEvent.click(screen.getByText("Filter"));

    expect(mockProps.onOpenFilters).toHaveBeenCalled();
  });

  it("calls confirmSendReminder when Send Reminder menu item is clicked", () => {
    renderHeader();

    const menuButton = screen.getByLabelText("More options");
    fireEvent.click(menuButton);

    fireEvent.click(screen.getByText("Send Reminder"));

    expect(mockProps.confirmSendReminder).toHaveBeenCalled();
  });

  it("calls confirmSettle when Settle Up menu item is clicked", () => {
    renderHeader();

    const menuButton = screen.getByLabelText("More options");
    fireEvent.click(menuButton);

    fireEvent.click(screen.getByText("Settle Up"));

    expect(mockProps.confirmSettle).toHaveBeenCalled();
  });

  it("disables Settle Up when loading", () => {
    renderHeader({ loading: true });

    const menuButton = screen.getByLabelText("More options");
    fireEvent.click(menuButton);

    const settleButton = screen.getByRole("button", { name: "Settle Up" });
    expect(settleButton).toBeDisabled();
  });

  it("shows initials when no profile photo", () => {
    renderHeader({
      friendName: {
        _id: "friend_123",
        username: "alice",
        profilePhotoUrl: null,
      },
    });

    expect(screen.getByText("A")).toBeInTheDocument();
  });

  it("navigates to friends page on back button click (mobile)", () => {
    renderHeader({ isMobile: true });

    // Back button is the first button in the header (before friend info)
    const buttons = screen.getAllByRole("button");
    const backButton = buttons[0];
    fireEvent.click(backButton);

    expect(mockProps.navigate).toHaveBeenCalledWith("/friends");
  });

  it("navigates to dashboard on back button click (desktop)", () => {
    renderHeader({ isMobile: false });

    // Back button is the first button in the header (before friend info)
    const buttons = screen.getAllByRole("button");
    const backButton = buttons[0];
    fireEvent.click(backButton);

    expect(mockProps.navigate).toHaveBeenCalledWith("/dashboard");
  });

  it("navigates to public profile when avatar is clicked", () => {
    renderHeader();

    const link = screen.getByTestId("link");
    expect(link).toHaveAttribute("href", "/public-profile/friend_123");
  });
});