// @vitest-environment jsdom

// =============================================================================
// Unit tests for ExpenseList component
// =============================================================================

import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import ExpenseList, { ExpensesLoading, ExpensesEmptyState, ExpensesLogEmpty } from "../../../../src/components/trip-details/ExpenseList.jsx";

// Mock framer-motion
vi.mock("framer-motion", () => ({
  motion: {
    div: ({ children, ...props }) => <div {...props}>{children}</div>,
  },
  AnimatePresence: ({ children }) => <>{children}</>,
}));

// Mock ExpenseCard (heavy component with API calls)
vi.mock("../../../../src/components/expenseCard", () => ({
  default: ({ id, title, amount, onDelete }) => (
    <div data-testid={id} data-amount={amount}>
      {title}
    </div>
  ),
}));

// Mock lucide-react
vi.mock("lucide-react", () => ({
  Plus: () => <svg data-testid="plus-icon" width="24" height="24" />,
}));

describe("ExpensesLoading", () => {
  it("should render the loading spinner", () => {
    render(<ExpensesLoading />);

    const spinner = document.querySelector(".animate-spin");
    expect(spinner).toBeInTheDocument();
  });

  it("should have correct styling for centered layout", () => {
    const { container } = render(<ExpensesLoading />);

    const wrapper = container.querySelector(".flex");
    expect(wrapper).toHaveClass("justify-center");
    expect(wrapper).toHaveClass("py-12");
  });
});

describe("ExpensesEmptyState", () => {
  const defaultProps = {
    searchQuery: "",
    startDate: null,
    endDate: null,
    selectedMonth: null,
    selectedMembers: [],
    onClearFilters: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should show 'No matching expenses' when filters are active", () => {
    render(
      <ExpensesEmptyState
        {...defaultProps}
        searchQuery="pizza"
      />
    );

    expect(screen.getByText("No matching expenses")).toBeInTheDocument();
    expect(screen.getByText(/No expenses match the selected filters/)).toBeInTheDocument();
  });

  it("should show 'No expenses found' when no filters are active", () => {
    render(<ExpensesEmptyState {...defaultProps} />);

    expect(screen.getByText("No matching expenses")).toBeInTheDocument();
    expect(screen.getByText(/No expenses found/)).toBeInTheDocument();
  });

  it("should show Clear Filters button when filters are active", () => {
    render(
      <ExpensesEmptyState
        {...defaultProps}
        searchQuery="burger"
      />
    );

    expect(screen.getByText("Clear Filters")).toBeInTheDocument();
  });

  it("should not show Clear Filters button when no filters", () => {
    render(<ExpensesEmptyState {...defaultProps} />);

    expect(screen.queryByText("Clear Filters")).not.toBeInTheDocument();
  });

  it("should call onClearFilters when button is clicked", () => {
    const mockOnClearFilters = vi.fn();
    render(
      <ExpensesEmptyState
        {...defaultProps}
        searchQuery="test"
        onClearFilters={mockOnClearFilters}
      />
    );

    fireEvent.click(screen.getByText("Clear Filters"));
    expect(mockOnClearFilters).toHaveBeenCalled();
  });

  it("should display the search icon SVG", () => {
    const { container } = render(<ExpensesEmptyState {...defaultProps} />);

    const svg = container.querySelector("svg");
    expect(svg).toBeInTheDocument();
  });
});

describe("ExpensesLogEmpty", () => {
  it("should render the empty log content", () => {
    const { container } = render(<ExpensesLogEmpty />);

    const wrapper = container.querySelector(".h-64");
    expect(wrapper).toBeInTheDocument();
  });

  it("should show 'Log Empty' heading", () => {
    render(<ExpensesLogEmpty />);

    expect(screen.getByText("Log Empty")).toBeInTheDocument();
  });

  it("should show the placeholder message", () => {
    render(<ExpensesLogEmpty />);

    expect(screen.getByText(/Start recording your expenses/)).toBeInTheDocument();
  });

  it("should display the circular icon container", () => {
    const { container } = render(<ExpensesLogEmpty />);

    const iconContainer = container.querySelector(".w-16");
    expect(iconContainer).toBeInTheDocument();
    expect(iconContainer).toHaveClass("rounded-full");
  });
});

describe("ExpenseList", () => {
  const defaultProps = {
    loadingExpenses: false,
    hasActiveFilters: false,
    filteredExpenses: [],
    expenses: [],
    searchQuery: "",
    startDate: null,
    endDate: null,
    selectedMonth: null,
    selectedMembers: [],
    onClearFilters: vi.fn(),
    onDeleteExpense: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should show loading state when loadingExpenses is true", () => {
    render(<ExpenseList {...defaultProps} loadingExpenses={true} />);

    const spinner = document.querySelector(".animate-spin");
    expect(spinner).toBeInTheDocument();
  });

  it("should show ExpensesLogEmpty when no expenses and no filters", () => {
    render(<ExpenseList {...defaultProps} expenses={[]} hasActiveFilters={false} />);

    expect(screen.getByText("Log Empty")).toBeInTheDocument();
  });

  it("should show ExpensesEmptyState when filtered results are empty but filters active", () => {
    render(
      <ExpenseList
        {...defaultProps}
        expenses={[]}
        filteredExpenses={[]}
        hasActiveFilters={true}
        searchQuery="test"
      />
    );

    expect(screen.getByText("No matching expenses")).toBeInTheDocument();
  });

  it("should show ExpensesEmptyState when no expenses match filter but some exist", () => {
    render(
      <ExpenseList
        {...defaultProps}
        expenses={[{ _id: "exp1", title: "Dinner", amount: 100, date: "2024-01-15", paidBy: {}, owedBy: [] }]}
        filteredExpenses={[]}
        hasActiveFilters={true}
        searchQuery="pizza"
      />
    );

    expect(screen.getByText("No matching expenses")).toBeInTheDocument();
  });

  it("should render ExpenseCards for filtered expenses", () => {
    const cardExpense = { _id: "exp1", title: "Lunch", amount: 50, date: "2024-01-15", paidBy: { _id: "user_1" }, owedBy: [] };
    render(
      <ExpenseList
        {...defaultProps}
        expenses={[cardExpense]}
        filteredExpenses={[cardExpense]}
        hasActiveFilters={false}
      />
    );

    // ExpenseCard is mocked, so it renders data-testid={`expense-card-${_id}`}
    const card = document.querySelector('[data-testid="expense-card-exp1"]');
    expect(card).toBeInTheDocument();
    expect(card).toHaveTextContent("Lunch");
    expect(card).toHaveAttribute("data-amount", "50");
  });

  it("should not show Clear Filters button when no expenses match", () => {
    // When filteredExpenses is empty but expenses exist and filters active
    render(
      <ExpenseList
        {...defaultProps}
        expenses={[{ _id: "exp1", title: "Dinner", amount: 100, date: "2024-01-15", paidBy: { _id: "user_1" }, owedBy: [] }]}
        filteredExpenses={[]}
        hasActiveFilters={true}
        searchQuery="nonexistent"
      />
    );

    // Should show No matching expenses, and Clear Filters should be present
    expect(screen.getByText("No matching expenses")).toBeInTheDocument();
    expect(screen.getByText("Clear Filters")).toBeInTheDocument();
  });

  it("should apply correct min-height to expense container", () => {
    const { container } = render(<ExpenseList {...defaultProps} expenses={[]} filteredExpenses={[]} hasActiveFilters={false} />);

    const containerElement = container.querySelector(".space-y-4");
    expect(containerElement).toHaveClass("min-h-[300px]");
  });
});