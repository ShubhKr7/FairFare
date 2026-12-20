// @vitest-environment jsdom

// =============================================================================
// Unit tests for MissionLog component
// =============================================================================

import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MissionLog } from "../../../../src/components/trip-details";

// Mock framer-motion
vi.mock("framer-motion", () => ({
  motion: {
    div: ({ children, ...props }) => <div {...props}>{children}</div>,
  },
  AnimatePresence: ({ children }) => <>{children}</>,
}));

// Mock lucide-react
vi.mock("lucide-react", () => ({
  Plus: () => <svg data-testid="plus-icon" width="24" height="24" />,
}));

describe("MissionLog", () => {
  const defaultProps = {
    onAddExpenseClick: vi.fn(),
    hasActiveFilters: false,
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should render the Mission Log heading", () => {
    render(<MissionLog {...defaultProps} />);

    expect(screen.getByText("Mission Log")).toBeInTheDocument();
  });

  it("should render the pulse indicator dot", () => {
    const { container } = render(<MissionLog {...defaultProps} />);

    const pulseDot = container.querySelector(".animate-pulse.rounded-full");
    expect(pulseDot).toBeInTheDocument();
    expect(pulseDot).toHaveClass("bg-emerald-500");
  });

  it("should render the Add Expense button with Plus icon", () => {
    render(<MissionLog {...defaultProps} />);

    expect(screen.getByTestId("plus-icon")).toBeInTheDocument();
    expect(screen.getByText("Add Expense")).toBeInTheDocument();
  });

  it("should have correct button styling when no filters", () => {
    const { container } = render(<MissionLog {...defaultProps} hasActiveFilters={false} />);

    const button = screen.getByText("Add Expense").closest("button");
    expect(button).toHaveClass("bg-indigo-600");
  });

  it("should be disabled when hasActiveFilters is true", () => {
    render(<MissionLog {...defaultProps} hasActiveFilters={true} />);

    const button = screen.getByText("Add Expense").closest("button");
    expect(button).toBeDisabled();
  });

  it("should have disabled styling when filters are active", () => {
    const { container } = render(<MissionLog {...defaultProps} hasActiveFilters={true} />);

    const button = screen.getByText("Add Expense").closest("button");
    expect(button).toHaveClass("bg-zinc-700/50");
    expect(button).toHaveClass("cursor-not-allowed");
  });

  it("should call onAddExpenseClick when button is clicked", () => {
    const mockOnAddExpenseClick = vi.fn();
    render(<MissionLog {...defaultProps} onAddExpenseClick={mockOnAddExpenseClick} />);

    const button = screen.getByText("Add Expense").closest("button");
    fireEvent.click(button);

    expect(mockOnAddExpenseClick).toHaveBeenCalled();
  });

  it("should not trigger callback when button is disabled", () => {
    const mockOnAddExpenseClick = vi.fn();
    render(<MissionLog {...defaultProps} onAddExpenseClick={mockOnAddExpenseClick} hasActiveFilters={true} />);

    const button = screen.getByText("Add Expense").closest("button");
    fireEvent.click(button);

    expect(mockOnAddExpenseClick).not.toHaveBeenCalled();
  });

  it("should render in the correct layout column", () => {
    const { container } = render(<MissionLog {...defaultProps} />);

    const wrapper = container.querySelector(".lg\\:col-span-8");
    expect(wrapper).toBeInTheDocument();
  });

  it("should have proper flex layout", () => {
    const { container } = render(<MissionLog {...defaultProps} />);

    const wrapper = container.querySelector(".flex.justify-between.items-center");
    expect(wrapper).toBeInTheDocument();
  });

  it("should apply active:scale-95 transition class to button", () => {
    const { container } = render(<MissionLog {...defaultProps} />);

    const button = screen.getByText("Add Expense").closest("button");
    expect(button).toHaveClass("active:scale-95");
  });
});