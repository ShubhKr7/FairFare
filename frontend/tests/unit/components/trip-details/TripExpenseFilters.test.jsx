// @vitest-environment jsdom

// =============================================================================
// Unit tests for TripExpenseFilters component
// =============================================================================

import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import { createRef } from "react";
import { TripExpenseFilters } from "../../../../src/components/trip-details";

// Mock framer-motion
vi.mock("framer-motion", () => ({
  motion: {
    div: ({ children, ...props }) => <div {...props}>{children}</div>,
  },
  AnimatePresence: ({ children }) => <>{children}</>,
}));

vi.mock("lucide-react", () => ({
  Search: () => <svg data-testid="search-icon" width="24" height="24" />,
  X: () => <svg data-testid="x-icon" width="24" height="24" />,
}));

// Mock DatePicker and MonthPicker (default-exported components).
// Each picker's trigger button submits a fixed value per label so tests
// can exercise the draft state deterministically.
vi.mock("../../../../src/components/DatePicker", () => ({
  __esModule: true,
  default: ({ value, onChange, label, placeholder }) => (
    <div data-testid={`date-picker-${label}`}>
      <label>{label}</label>
      <button
        type="button"
        data-testid={`date-picker-${label}-trigger`}
        onClick={() => onChange(label === "From" ? "2024-05-10" : "2024-05-01")}
      >
        {value || placeholder}
      </button>
    </div>
  ),
}));

vi.mock("../../../../src/components/MonthPicker", () => ({
  __esModule: true,
  default: ({ value, onChange }) => (
    <div data-testid="month-picker">
      <button
        type="button"
        data-testid="month-picker-trigger"
        onClick={() => onChange("2024-05")}
      >
        {value || "Select Month"}
      </button>
    </div>
  ),
}));

describe("TripExpenseFilters", () => {
  const defaultProps = {
    searchQuery: "",
    startDate: "",
    endDate: "",
    selectedMonth: "",
    onApply: vi.fn(),
    onClearAll: vi.fn(),
  };

  const renderWithRef = (props = {}) => {
    const ref = createRef();
    const utils = render(<TripExpenseFilters {...defaultProps} {...props} ref={ref} />);
    return { ...utils, ref };
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders no dialog when closed", () => {
    renderWithRef();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("exposes open/close via ref", () => {
    const { ref } = renderWithRef();
    expect(typeof ref.current.open).toBe("function");
    expect(typeof ref.current.close).toBe("function");
  });

  it("opens the dialog via ref.current.open()", () => {
    const { ref } = renderWithRef();

    act(() => {
      ref.current.open();
    });

    expect(screen.getByRole("dialog", { name: "Expense filters" })).toBeInTheDocument();
    expect(screen.getByText("Filter expenses")).toBeInTheDocument();
  });

  it("closes the dialog via ref.current.close()", () => {
    const { ref } = renderWithRef();

    act(() => {
      ref.current.open();
    });
    expect(screen.getByRole("dialog")).toBeInTheDocument();

    act(() => {
      ref.current.close();
    });
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("syncs draft values from props when opened", () => {
    const { ref } = renderWithRef({ searchQuery: "pizza" });

    act(() => {
      ref.current.open();
    });

    const searchInput = screen.getByPlaceholderText(
      "Search by title, category, or username..."
    );
    expect(searchInput).toHaveValue("pizza");
  });

  it("lets the user type into the search input and clears via the X button", () => {
    const { ref } = renderWithRef({ searchQuery: "pizza" });

    act(() => {
      ref.current.open();
    });

    const searchInput = screen.getByPlaceholderText(
      "Search by title, category, or username..."
    );
    fireEvent.change(searchInput, { target: { value: "pasta" } });
    expect(searchInput).toHaveValue("pasta");

    const clearButton = screen.getByRole("button", { name: "Clear search" });
    fireEvent.click(clearButton);
    expect(searchInput).toHaveValue("");
  });

  it("applies filters with the current draft values", () => {
    const onApply = vi.fn();
    const { ref } = renderWithRef({ searchQuery: "pizza", onApply });

    act(() => {
      ref.current.open();
    });

    fireEvent.click(screen.getByRole("button", { name: "Apply Filters" }));

    expect(onApply).toHaveBeenCalledWith({
      searchQuery: "pizza",
      startDate: "",
      endDate: "",
      selectedMonth: "",
    });

    // dialog closes after applying
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("clears all filters and closes on 'Clear all'", () => {
    const onClearAll = vi.fn();
    const { ref } = renderWithRef({
      searchQuery: "pizza",
      startDate: "2024-05-01",
      onClearAll,
    });

    act(() => {
      ref.current.open();
    });

    const searchInput = screen.getByPlaceholderText(
      "Search by title, category, or username..."
    );
    expect(searchInput).toHaveValue("pizza");

    fireEvent.click(screen.getByRole("button", { name: "Clear all" }));

    expect(onClearAll).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("closes via the dialog close button", () => {
    const { ref } = renderWithRef();

    act(() => {
      ref.current.open();
    });

    fireEvent.click(screen.getByRole("button", { name: "Close filters" }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("closes via the backdrop overlay click", () => {
    const { ref, container } = renderWithRef();

    act(() => {
      ref.current.open();
    });

    const overlay = container.querySelector(".bg-black\\/60");
    expect(overlay).toBeInTheDocument();
    fireEvent.click(overlay);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("does not close when clicking inside the dialog (stopPropagation)", () => {
    const { ref } = renderWithRef();

    act(() => {
      ref.current.open();
    });

    const dialog = screen.getByRole("dialog");
    fireEvent.click(dialog);

    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("closes on Escape key", () => {
    const { ref } = renderWithRef();

    act(() => {
      ref.current.open();
    });

    act(() => {
      fireEvent.keyDown(document, { key: "Escape" });
    });

    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("keeps the dialog open on unrelated key presses", () => {
    const { ref } = renderWithRef();

    act(() => {
      ref.current.open();
    });

    fireEvent.keyDown(document, { key: "Enter" });
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("sets start date from the From picker and clears end date when end < start", () => {
    const onApply = vi.fn();
    const { ref } = renderWithRef({ onApply });

    act(() => {
      ref.current.open();
    });

    // First set the end date (via the "To" picker)
    fireEvent.click(screen.getByTestId("date-picker-To-trigger"));
    // Then set the start date to a later date — end should be cleared
    fireEvent.click(screen.getByTestId("date-picker-From-trigger"));

    // Apply and inspect the submitted drafts
    fireEvent.click(screen.getByRole("button", { name: "Apply Filters" }));
    expect(onApply).toHaveBeenCalledWith(
      expect.objectContaining({
        endDate: "",
      })
    );
    expect(onApply.mock.calls.at(-1)[0].startDate).toBe("2024-05-10");
  });

  it("clears the month draft when a start/end date is chosen (mutual exclusion)", () => {
    const onApply = vi.fn();
    const { ref } = renderWithRef({ selectedMonth: "2024-05", onApply });

    act(() => {
      ref.current.open();
    });

    // Pick a start date — the mutual-exclusion effect should clear the month
    fireEvent.click(screen.getByTestId("date-picker-From-trigger"));

    fireEvent.click(screen.getByRole("button", { name: "Apply Filters" }));
    expect(onApply.mock.calls.at(-1)[0]).toEqual({
      searchQuery: "",
      startDate: "2024-05-10",
      endDate: "",
      selectedMonth: "",
    });
  });

  it("clears date drafts when a month is chosen (mutual exclusion)", () => {
    const onApply = vi.fn();
    const { ref } = renderWithRef({
      startDate: "2024-05-01",
      onApply,
    });

    act(() => {
      ref.current.open();
    });

    // Pick a month — the mutual-exclusion effect should clear the dates
    fireEvent.click(screen.getByTestId("month-picker-trigger"));

    fireEvent.click(screen.getByRole("button", { name: "Apply Filters" }));
    expect(onApply.mock.calls.at(-1)[0]).toEqual({
      searchQuery: "",
      startDate: "",
      endDate: "",
      selectedMonth: "2024-05",
    });
  });

  it("shows no date/month values in a fresh dialog", () => {
    const { ref } = renderWithRef();

    act(() => {
      ref.current.open();
    });

    expect(screen.getByTestId("date-picker-From-trigger")).toHaveTextContent(
      "Start date"
    );
    expect(screen.getByTestId("date-picker-To-trigger")).toHaveTextContent(
      "End date"
    );
    expect(screen.getByTestId("month-picker-trigger")).toHaveTextContent(
      "Select Month"
    );
  });
});
