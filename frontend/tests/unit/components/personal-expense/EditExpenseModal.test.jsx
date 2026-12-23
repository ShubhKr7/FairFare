// =============================================================================
// frontend/tests/unit/components/personal-expense/EditExpenseModal.test.jsx
// Unit tests for the personal-expense EditExpenseModal component
// =============================================================================

// @vitest-environment jsdom

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import React from "react";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";

vi.mock("../../../../src/components/DatePicker", () => ({
  default: ({ onChange, value }) =>
    React.createElement("input", {
      "data-testid": "datepicker",
      value: value ?? "",
      onChange: (e) => onChange(e.target.value),
    }),
}));

import {
  EditExpenseModal,
} from "../../../../src/components/personal-expense/EditExpenseModal";

describe("EditExpenseModal component (personal-expense)", () => {
  const editExpense = { _id: "64f2a1b2c3d4e5f6", title: "Coffee" };
  const editForm = {
    description: "Coffee",
    amount: "12",
    date: "2024-01-01",
    time: "09:00",
  };

  const makeProps = (overrides = {}) => ({
    editExpense,
    setEditExpense: vi.fn(),
    editForm,
    setEditForm: vi.fn(),
    saveEditExpense: vi.fn(),
    ...overrides,
  });

  beforeEach(() => vi.clearAllMocks());
  afterEach(() => cleanup());

  it("renders nothing when editExpense is null", () => {
    const { container } = render(
      <EditExpenseModal {...makeProps({ editExpense: null })} />
    );
    expect(container.textContent).toBe("");
  });

  it("renders the form when editExpense is set", () => {
    render(<EditExpenseModal {...makeProps()} />);
    expect(screen.getByText("Edit Ledger")).toBeInTheDocument();
    // _id sliced to its last six characters
    expect(screen.getByText(/d4e5f6/i)).toBeInTheDocument();
    expect(screen.getByDisplayValue("Coffee")).toBeInTheDocument();
    expect(screen.getByDisplayValue("12")).toBeInTheDocument();
    expect(screen.getByDisplayValue("09:00")).toBeInTheDocument();
  });

  it("updates the label field", () => {
    const setEditForm = vi.fn();
    render(<EditExpenseModal {...makeProps({ setEditForm })} />);
    fireEvent.change(screen.getByDisplayValue("Coffee"), {
      target: { value: "Tea" },
    });
    expect(setEditForm).toHaveBeenCalledWith({ ...editForm, description: "Tea" });
  });

  it("updates the amount field", () => {
    const setEditForm = vi.fn();
    render(<EditExpenseModal {...makeProps({ setEditForm })} />);
    fireEvent.change(screen.getByDisplayValue("12"), {
      target: { value: "20" },
    });
    expect(setEditForm).toHaveBeenCalledWith({ ...editForm, amount: "20" });
  });

  it("updates the date via the DatePicker", () => {
    const setEditForm = vi.fn();
    render(<EditExpenseModal {...makeProps({ setEditForm })} />);
    fireEvent.change(screen.getByTestId("datepicker"), {
      target: { value: "2024-05-05" },
    });
    expect(setEditForm).toHaveBeenCalledWith({ ...editForm, date: "2024-05-05" });
  });

  it("updates the time field", () => {
    const setEditForm = vi.fn();
    render(<EditExpenseModal {...makeProps({ setEditForm })} />);
    fireEvent.change(screen.getByDisplayValue("09:00"), {
      target: { value: "10:30" },
    });
    expect(setEditForm).toHaveBeenCalledWith({ ...editForm, time: "10:30" });
  });

  it("discards the edit via the Discard button", () => {
    const setEditExpense = vi.fn();
    const saveEditExpense = vi.fn();
    render(
      <EditExpenseModal
        {...makeProps({ setEditExpense, saveEditExpense })}
      />
    );
    fireEvent.click(screen.getByRole("button", { name: "Discard" }));
    expect(setEditExpense).toHaveBeenCalledWith(null);
    expect(saveEditExpense).not.toHaveBeenCalled();
  });

  it("saves the edit via the Commit button", () => {
    const saveEditExpense = vi.fn();
    const setEditExpense = vi.fn();
    render(
      <EditExpenseModal
        {...makeProps({ saveEditExpense, setEditExpense })}
      />
    );
    fireEvent.click(screen.getByRole("button", { name: "Commit" }));
    expect(saveEditExpense).toHaveBeenCalledTimes(1);
    expect(setEditExpense).not.toHaveBeenCalled();
  });

  it("closes via backdrop click", () => {
    const setEditExpense = vi.fn();
    const { container } = render(
      <EditExpenseModal
        {...makeProps({ setEditExpense })}
      />
    );
    // Click the outermost motion.div backdrop - click the first child of container
    fireEvent.click(container.firstChild);
    expect(setEditExpense).toHaveBeenCalledWith(null);
  });

  it("does not close when the card itself is clicked", () => {
    const setEditExpense = vi.fn();
    render(<EditExpenseModal {...makeProps({ setEditExpense })} />);
    fireEvent.click(screen.getByText("Edit Ledger"));
    expect(setEditExpense).not.toHaveBeenCalled();
  });
});
