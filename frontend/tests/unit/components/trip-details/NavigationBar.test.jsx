// @vitest-environment jsdom

// =============================================================================
// Unit tests for NavigationBar component
// =============================================================================

import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { NavigationBar } from "../../../../src/components/trip-details";

// Mock framer-motion
vi.mock("framer-motion", () => ({
  motion: {
    div: ({ children, ...props }) => <div {...props}>{children}</div>,
  },
  AnimatePresence: ({ children }) => <>{children}</>,
}));

// Mock lucide-react
vi.mock("lucide-react", () => ({
  ArrowLeft: () => <svg data-testid="arrow-left-icon" width="24" height="24" />,
}));

describe("NavigationBar", () => {
  const defaultProps = {
    handleBackClick: vi.fn(),
    showArchiveConfirmation: false,
    setShowArchiveConfirmation: vi.fn(),
    isArchived: false,
    showLeaveConfirmation: false,
    setShowLeaveConfirmation: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should render the Back button", () => {
    render(<NavigationBar {...defaultProps} />);

    expect(screen.getByText("Back")).toBeInTheDocument();
    expect(screen.getByTestId("arrow-left-icon")).toBeInTheDocument();
  });

  it("should call handleBackClick when Back button is clicked", () => {
    const mockHandleBackClick = vi.fn();
    render(<NavigationBar {...defaultProps} handleBackClick={mockHandleBackClick} />);

    const backButton = screen.getByText("Back").closest("button");
    fireEvent.click(backButton);

    expect(mockHandleBackClick).toHaveBeenCalled();
  });

  it("should render Archive button with 'Archive' text when not archived", () => {
    render(<NavigationBar {...defaultProps} isArchived={false} />);

    expect(screen.getByText("Archive")).toBeInTheDocument();
  });

  it("should render Archive button with 'Unarchive' text when archived", () => {
    render(<NavigationBar {...defaultProps} isArchived={true} />);

    expect(screen.getByText("Unarchive")).toBeInTheDocument();
  });

  it("should call setShowArchiveConfirmation when Archive button is clicked", () => {
    const mockSetShowArchiveConfirmation = vi.fn();
    render(
      <NavigationBar
        {...defaultProps}
        setShowArchiveConfirmation={mockSetShowArchiveConfirmation}
      />
    );

    const archiveButton = screen.getByText("Archive");
    fireEvent.click(archiveButton);

    expect(mockSetShowArchiveConfirmation).toHaveBeenCalledWith(true);
  });

  it("should show Leave Group button", () => {
    render(<NavigationBar {...defaultProps} />);

    expect(screen.getByText("Leave Group")).toBeInTheDocument();
  });

  it("should call setShowLeaveConfirmation when Leave Group is clicked", () => {
    const mockSetShowLeaveConfirmation = vi.fn();
    render(
      <NavigationBar
        {...defaultProps}
        setShowLeaveConfirmation={mockSetShowLeaveConfirmation}
      />
    );

    const leaveButton = screen.getByText("Leave Group");
    fireEvent.click(leaveButton);

    expect(mockSetShowLeaveConfirmation).toHaveBeenCalledWith(true);
  });

  it("should apply correct styling for unarchived state", () => {
    const { container } = render(<NavigationBar {...defaultProps} isArchived={false} />);

    const archiveButton = screen.getByText("Archive").closest("button");
    expect(archiveButton).toHaveClass("text-amber-500");
    expect(archiveButton).toHaveClass("hover:text-amber-400");
    expect(archiveButton).toHaveClass("hover:bg-amber-500/10");
  });

  it("should apply correct styling for archived state", () => {
    const { container } = render(<NavigationBar {...defaultProps} isArchived={true} />);

    const archiveButton = screen.getByText("Unarchive").closest("button");
    expect(archiveButton).toHaveClass("text-emerald-500");
    expect(archiveButton).toHaveClass("hover:text-emerald-400");
    expect(archiveButton).toHaveClass("hover:bg-emerald-500/10");
  });

  it("should have proper layout with flexbox", () => {
    const { container } = render(<NavigationBar {...defaultProps} />);

    const navWrapper = container.querySelector(".flex.justify-between.items-center");
    expect(navWrapper).toBeInTheDocument();
  });

  it("should render buttons in a flex container", () => {
    const { container } = render(<NavigationBar {...defaultProps} />);

    const buttonContainer = container.querySelector(".flex.items-center.gap-2");
    expect(buttonContainer).toBeInTheDocument();
  });

  it("should have proper gap between buttons", () => {
    const { container } = render(<NavigationBar {...defaultProps} />);

    const buttonContainer = container.querySelector(".flex.items-center.gap-2");
    expect(buttonContainer).toHaveClass("gap-2");
  });
});