// =============================================================================
// frontend/tests/unit/components/edit-personal-transaction/ExpenseForm.test.jsx
// Unit tests for the ExpenseForm component
// =============================================================================

// @vitest-environment jsdom

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import React from "react";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";

// ExpenseForm imports these icons; the global lucide-react stub does not.
vi.mock("lucide-react", () => ({
  Loader2: (props) =>
    React.createElement("svg", { "data-testid": "loader2-icon", ...props }),
  Receipt: (props) =>
    React.createElement("svg", { "data-testid": "receipt-icon", ...props }),
  Clock: (props) =>
    React.createElement("svg", { "data-testid": "clock-icon", ...props }),
}));

vi.mock("../../../../src/components/DatePicker", () => ({
  default: ({ value, onChange }) =>
    React.createElement("input", {
      "data-testid": "datepicker",
      type: "text",
      value,
      onChange: (e) => onChange(e.target.value),
    }),
}));

import { ExpenseForm } from "../../../../src/components/edit-personal-transaction/ExpenseForm";

describe("ExpenseForm component (edit-personal-transaction)", () => {
  const form = {
    amount: "100",
    description: "Coffee",
    date: "2026-01-02",
    time: "10:30",
  };

  const setForm = vi.fn();
  const handleSave = vi.fn();

  const renderForm = (props = {}) =>
    render(
      <ExpenseForm
        form={form}
        setForm={setForm}
        handleSave={handleSave}
        isLoading={false}
        {...props}
      />
    );

  beforeEach(() => vi.clearAllMocks());
  afterEach(() => cleanup());

  it("renders the labels, icons and form fields with values", () => {
    renderForm();
    expect(screen.getByText("Total Amount")).toBeInTheDocument();
    expect(screen.getByText("Label / Description")).toBeInTheDocument();
    expect(screen.getByText("Date")).toBeInTheDocument();
    expect(screen.getByText("Time")).toBeInTheDocument();
    expect(screen.getByTestId("receipt-icon")).toBeInTheDocument();
    expect(screen.getByTestId("clock-icon")).toBeInTheDocument();
    expect(screen.getByDisplayValue("100")).toBeInTheDocument();
    expect(screen.getByDisplayValue("Coffee")).toBeInTheDocument();
    expect(screen.getByDisplayValue("2026-01-02")).toBeInTheDocument();
    expect(screen.getByDisplayValue("10:30")).toBeInTheDocument();
  });

  it("updates the amount via setForm", () => {
    renderForm();
    fireEvent.change(screen.getByDisplayValue("100"), { target: { value: "250" } });
    expect(setForm).toHaveBeenCalledWith({
      ...form,
      amount: "250",
    });
  });

  it("updates the description via setForm", () => {
    renderForm();
    fireEvent.change(screen.getByDisplayValue("Coffee"), { target: { value: "Lunch" } });
    expect(setForm).toHaveBeenCalledWith({
      ...form,
      description: "Lunch",
    });
  });

  it("updates the date via the DatePicker onChange", () => {
    renderForm();
    fireEvent.change(screen.getByTestId("datepicker"), { target: { value: "2026-03-05" } });
    expect(setForm).toHaveBeenCalledWith({
      ...form,
      date: "2026-03-05",
    });
  });

  it("updates the time via setForm", () => {
    renderForm();
    fireEvent.change(screen.getByDisplayValue("10:30"), { target: { value: "18:45" } });
    expect(setForm).toHaveBeenCalledWith({
      ...form,
      time: "18:45",
    });
  });

  it("shows 'Update Protocol' and calls handleSave when idle", () => {
    renderForm();
    const button = screen.getByRole("button", { name: "Update Protocol" });
    expect(button).not.toBeDisabled();
    fireEvent.click(button);
    expect(handleSave).toHaveBeenCalled();
  });

  it("shows the loader and disables the save button while loading", () => {
    renderForm({ isLoading: true });
    expect(screen.getByTestId("loader2-icon")).toBeInTheDocument();
    expect(screen.queryByText("Update Protocol")).toBeNull();
    const button = screen.getByRole("button");
    expect(button).toBeDisabled();
    expect(screen.queryByTestId("loader2-icon")).toBeInTheDocument();
  });
});
