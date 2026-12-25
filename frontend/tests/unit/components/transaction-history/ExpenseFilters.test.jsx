// =============================================================================
// frontend/tests/unit/components/transaction-history/ExpenseFilters.test.jsx
// -----------------------------------------------------------------------------
// Unit/Integration tests for the ExpenseFilters component
// =============================================================================

// @vitest-environment jsdom

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import React from "react";
import { render, screen, fireEvent, waitFor, cleanup, act } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";

// Stub DatePicker and MonthPicker
vi.mock("../../../../src/components/DatePicker", () => ({
  default: ({ value, onChange, label, placeholder, buttonClassName }) => (
    React.createElement("div", { "data-testid": `datepicker-${label.toLowerCase()}` }, [
      React.createElement("label", { key: "label" }, label),
      React.createElement("input", {
        key: "input",
        type: "text",
        value: value,
        onChange: (e) => onChange(e.target.value),
        placeholder: placeholder,
        "data-testid": `datepicker-input-${label.toLowerCase()}`,
      }),
    ])
  ),
}));

vi.mock("../../../../src/components/MonthPicker", () => ({
  default: ({ value, onChange }) => (
    React.createElement("div", { "data-testid": "monthpicker" }, [
      React.createElement("label", { key: "label" }, "Month"),
      React.createElement("input", {
        key: "input",
        type: "text",
        value: value,
        onChange: (e) => onChange(e.target.value),
        "data-testid": "monthpicker-input",
      }),
    ])
  ),
}));

import ExpenseFilters from "../../../../src/components/transaction-history/ExpenseFilters";

describe("ExpenseFilters component", () => {
  const mockOnApply = vi.fn();
  const mockOnClearAll = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  const renderFilters = (props = {}) => {
    // Create a ref object that matches the component's expected ref type
    const ref = React.createRef();

    const result = render(
      React.createElement(ExpenseFilters, {
        ref,
        searchQuery: "",
        startDate: "",
        endDate: "",
        selectedMonth: "",
        onApply: mockOnApply,
        onClearAll: mockOnClearAll,
        ...props,
      })
    );
    return { ...result, ref };
  };

  it("renders filter button when closed", () => {
    renderFilters();

    // The component is initially closed, so the dialog shouldn't be visible
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("opens filter dialog when ref.open() is called", () => {
    const { ref } = renderFilters();

    act(() => {
      ref.current.open();
    });

    expect(screen.getByRole("dialog", { name: /expense filters/i })).toBeInTheDocument();
    expect(screen.getByText("Filter expenses")).toBeInTheDocument();
  });

  it("closes filter dialog when ref.close() is called", () => {
    const { ref } = renderFilters();

    act(() => {
      ref.current.open();
    });
    expect(screen.getByRole("dialog")).toBeInTheDocument();

    act(() => {
      ref.current.close();
    });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("shows search input with placeholder", () => {
    const { ref } = renderFilters();

    act(() => {
      ref.current.open();
    });

    expect(screen.getByPlaceholderText("Search by title, category, or username...")).toBeInTheDocument();
  });

  it("updates draft search query on input change", () => {
    const { ref } = renderFilters();

    act(() => {
      ref.current.open();
    });

    const searchInput = screen.getByPlaceholderText("Search by title, category, or username...");
    fireEvent.change(searchInput, { target: { value: "coffee" } });

    expect(searchInput.value).toBe("coffee");
  });

  it("shows clear search button when search query has value", () => {
    const { ref } = renderFilters();

    act(() => {
      ref.current.open();
    });

    const searchInput = screen.getByPlaceholderText("Search by title, category, or username...");
    fireEvent.change(searchInput, { target: { value: "coffee" } });

    expect(screen.getByLabelText("Clear search")).toBeInTheDocument();
  });

  it("clears search query when clear button is clicked", () => {
    const { ref } = renderFilters();

    act(() => {
      ref.current.open();
    });

    const searchInput = screen.getByPlaceholderText("Search by title, category, or username...");
    fireEvent.change(searchInput, { target: { value: "coffee" } });

    fireEvent.click(screen.getByLabelText("Clear search"));

    expect(screen.getByPlaceholderText("Search by title, category, or username...")).toHaveValue("");
  });

  it("renders date pickers for start and end dates", () => {
    const { ref } = renderFilters();

    act(() => {
      ref.current.open();
    });

    expect(screen.getByTestId("datepicker-from")).toBeInTheDocument();
    expect(screen.getByTestId("datepicker-to")).toBeInTheDocument();
  });

  it("renders month picker", () => {
    const { ref } = renderFilters();

    act(() => {
      ref.current.open();
    });

    expect(screen.getByTestId("monthpicker")).toBeInTheDocument();
  });

  it("calls onApply with filter values when Apply Filters is clicked", () => {
    const { ref } = renderFilters();

    act(() => {
      ref.current.open();
    });

    const searchInput = screen.getByPlaceholderText("Search by title, category, or username...");
    fireEvent.change(searchInput, { target: { value: "coffee" } });

    fireEvent.click(screen.getByText("Apply Filters"));

    expect(mockOnApply).toHaveBeenCalledWith(
      expect.objectContaining({
        searchQuery: "coffee",
      })
    );
  });

  it("closes dialog when Apply Filters is clicked", () => {
    const { ref } = renderFilters();

    act(() => {
      ref.current.open();
    });

    fireEvent.click(screen.getByText("Apply Filters"));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("calls onClearAll and closes dialog when Clear all is clicked", () => {
    const { ref } = renderFilters();

    act(() => {
      ref.current.open();
    });

    fireEvent.click(screen.getByText("Clear all"));

    expect(mockOnClearAll).toHaveBeenCalled();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("closes dialog on Escape key press", () => {
    const { ref } = renderFilters();

    act(() => {
      ref.current.open();
    });

    fireEvent.keyDown(document, { key: "Escape" });

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("syncs draft values with props when opened", () => {
    const { ref } = renderFilters({
      searchQuery: "initial",
      startDate: "2024-01-01",
      endDate: "2024-01-31",
      selectedMonth: "",
    });

    act(() => {
      ref.current.open();
    });

    expect(screen.getByPlaceholderText("Search by title, category, or username...").value).toBe("initial");
    expect(screen.getByTestId("datepicker-input-from").value).toBe("2024-01-01");
    expect(screen.getByTestId("datepicker-input-to").value).toBe("2024-01-31");
    expect(screen.getByTestId("monthpicker-input").value).toBe("");
  });

  it("resets dates when month is selected", () => {
    const { ref } = renderFilters();

    act(() => {
      ref.current.open();
    });

    // Set dates first
    fireEvent.change(screen.getByTestId("datepicker-input-from"), { target: { value: "2024-01-01" } });
    fireEvent.change(screen.getByTestId("datepicker-input-to"), { target: { value: "2024-01-31" } });

    // Then select month
    fireEvent.change(screen.getByTestId("monthpicker-input"), { target: { value: "2024-02" } });

    // Dates should be cleared
    expect(screen.getByTestId("datepicker-input-from").value).toBe("");
    expect(screen.getByTestId("datepicker-input-to").value).toBe("");
  });

  it("resets month when dates are changed", () => {
    const { ref } = renderFilters();

    act(() => {
      ref.current.open();
    });

    // Set month first
    fireEvent.change(screen.getByTestId("monthpicker-input"), { target: { value: "2024-02" } });
    expect(screen.getByTestId("monthpicker-input").value).toBe("2024-02");

    // Then change date
    fireEvent.change(screen.getByTestId("datepicker-input-from"), { target: { value: "2024-01-01" } });

    // Month should be cleared
    expect(screen.getByTestId("monthpicker-input").value).toBe("");
  });

  it("clears end date when start date is after end date", () => {
    const { ref } = renderFilters();

    act(() => {
      ref.current.open();
    });

    // Set both start and end dates
    fireEvent.change(screen.getByTestId("datepicker-input-from"), { target: { value: "2024-01-01" } });
    fireEvent.change(screen.getByTestId("datepicker-input-to"), { target: { value: "2024-01-31" } });

    expect(screen.getByTestId("datepicker-input-from").value).toBe("2024-01-01");
    expect(screen.getByTestId("datepicker-input-to").value).toBe("2024-01-31");

    // Now set start date after end date - should clear end date
    fireEvent.change(screen.getByTestId("datepicker-input-from"), { target: { value: "2024-02-01" } });

    expect(screen.getByTestId("datepicker-input-from").value).toBe("2024-02-01");
    expect(screen.getByTestId("datepicker-input-to").value).toBe("");
  });
});