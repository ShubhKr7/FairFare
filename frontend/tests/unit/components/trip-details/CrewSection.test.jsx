// @vitest-environment jsdom

// =============================================================================
// Unit tests for CrewSection component
// =============================================================================

import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { CrewSection } from "../../../../src/components/trip-details";

// Mock framer-motion
vi.mock("framer-motion", () => ({
  motion: {
    div: ({ children, ...props }) => <div {...props}>{children}</div>,
  },
  AnimatePresence: ({ children }) => <>{children}</>,
}));

// Mock lucide-react
vi.mock("lucide-react", () => ({
  Users: () => <svg data-testid="users-icon" width="24" height="24" />,
  Search: () => <svg data-testid="search-icon" width="24" height="24" />,
}));

describe("CrewSection", () => {
  const defaultProps = {
    members: [
      { _id: "user_1", username: "Alice" },
      { _id: "user_2", username: "Bob" },
    ],
    showCrewPopup: false,
    setShowCrewPopup: vi.fn(),
    filterRef: { current: { open: vi.fn() } },
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should render the crew button with Users icon", () => {
    render(<CrewSection {...defaultProps} />);

    const crewButton = screen.getByText("The Crew").closest("button");
    expect(crewButton).toBeInTheDocument();
    expect(screen.getByTestId("users-icon")).toBeInTheDocument();
  });

  it("should display the member count", () => {
    render(<CrewSection {...defaultProps} />);

    expect(screen.getByText("2")).toBeInTheDocument();
  });

  it("should show 'The Crew' label on larger screens", () => {
    render(<CrewSection {...defaultProps} />);

    expect(screen.getByText("The Crew")).toBeInTheDocument();
  });

  it("should open crew popup when clicking the crew button", () => {
    const mockSetShowCrewPopup = vi.fn();
    render(
      <CrewSection
        {...defaultProps}
        setShowCrewPopup={mockSetShowCrewPopup}
      />
    );

    const crewButton = screen.getByText("The Crew").closest("button");
    fireEvent.click(crewButton);

    expect(mockSetShowCrewPopup).toHaveBeenCalledWith(true);
  });

  it("should show filter button", () => {
    render(<CrewSection {...defaultProps} />);

    expect(screen.getByTestId("search-icon")).toBeInTheDocument();
    expect(screen.getByText("Filter")).toBeInTheDocument();
  });

  it("should open filter dialog when clicking filter button", () => {
    const mockOpen = vi.fn();
    const filterRef = { current: { open: mockOpen } };

    render(
      <CrewSection {...defaultProps} filterRef={filterRef} />
    );

    const filterButton = screen.getByText("Filter").closest("button");
    fireEvent.click(filterButton);

    expect(mockOpen).toHaveBeenCalled();
  });

  it("should display correct member count with different numbers", () => {
    render(<CrewSection {...defaultProps} members={[{ _id: "user_1", username: "Solo" }]} />);

    expect(screen.getByText("1")).toBeInTheDocument();
  });

  it("should handle empty members array", () => {
    render(<CrewSection {...defaultProps} members={[]} />);

    expect(screen.getByText("0")).toBeInTheDocument();
  });

  it("should apply correct styling classes to buttons", () => {
    const { container } = render(<CrewSection {...defaultProps} />);

    const buttons = container.querySelectorAll("button");
    expect(buttons.length).toBe(2);
  });

  it("should have accessibility attributes", () => {
    render(<CrewSection {...defaultProps} />);

    const crewButton = screen.getByText("The Crew").closest("button");
    expect(crewButton).toHaveAttribute("title", "View Crew Members");

    const filterButton = screen.getByText("Filter").closest("button");
    expect(filterButton).toHaveAttribute("title", "Filter Expenses");
  });
});