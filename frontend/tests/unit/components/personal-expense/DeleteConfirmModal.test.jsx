// =============================================================================
// frontend/tests/unit/components/personal-expense/DeleteConfirmModal.test.jsx
// Unit tests for the personal-expense DeleteConfirmModal component
// =============================================================================

// @vitest-environment jsdom

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";

import {
  DeleteConfirmModal,
} from "../../../../src/components/personal-expense/DeleteConfirmModal";

describe("DeleteConfirmModal component (personal-expense)", () => {
  const confirm = {
    title: "Coffee",
    description: "Morning brew",
    amount: 123.4,
  };

  beforeEach(() => vi.clearAllMocks());
  afterEach(() => cleanup());

  it("renders nothing when deleteConfirm is null", () => {
    const { container } = render(
      <DeleteConfirmModal
        deleteConfirm={null}
        setDeleteConfirm={vi.fn()}
        deleteExpense={vi.fn()}
      />
    );
    expect(container.textContent).toBe("");
  });

  it("shows the title, subtitle and formatted amount", () => {
    render(
      <DeleteConfirmModal
        deleteConfirm={confirm}
        setDeleteConfirm={vi.fn()}
        deleteExpense={vi.fn()}
      />
    );
    expect(screen.getByText("Purge Records?")).toBeInTheDocument();
    expect(screen.getByText("Coffee")).toBeInTheDocument();
    expect(screen.getByText("₹123.40")).toBeInTheDocument();
  });

  it("falls back to the description when there is no title", () => {
    render(
      <DeleteConfirmModal
        deleteConfirm={{ description: "Morning brew", amount: 1 }}
        setDeleteConfirm={vi.fn()}
        deleteExpense={vi.fn()}
      />
    );
    expect(screen.getByText("Morning brew")).toBeInTheDocument();
  });

  it("displays only the amount when neither title nor description exists", () => {
    render(
      <DeleteConfirmModal
        deleteConfirm={{ amount: 9 }}
        setDeleteConfirm={vi.fn()}
        deleteExpense={vi.fn()}
      />
    );
    expect(screen.getByText("₹9.00")).toBeInTheDocument();
  });

  it("closes the modal when the backdrop is clicked", () => {
    const setDeleteConfirm = vi.fn();
    const { container } = render(
      <DeleteConfirmModal
        deleteConfirm={confirm}
        setDeleteConfirm={setDeleteConfirm}
        deleteExpense={vi.fn()}
      />
    );
    // The backdrop is the first div; the card stops propagation so clicking
    // the backdrop directly invokes setDeleteConfirm(null).
    fireEvent.click(container.firstChild);
    expect(setDeleteConfirm).toHaveBeenCalledWith(null);
  });

  it("does not close when the card itself is clicked", () => {
    const setDeleteConfirm = vi.fn();
    render(
      <DeleteConfirmModal
        deleteConfirm={confirm}
        setDeleteConfirm={setDeleteConfirm}
        deleteExpense={vi.fn()}
      />
    );
    // Click an element inside the card: stopPropagation keeps the backdrop
    // handler from firing.
    fireEvent.click(screen.getByText("Purge Records?"));
    expect(setDeleteConfirm).not.toHaveBeenCalled();
  });

  it("retreats without deleting", () => {
    const setDeleteConfirm = vi.fn();
    const deleteExpense = vi.fn();
    render(
      <DeleteConfirmModal
        deleteConfirm={confirm}
        setDeleteConfirm={setDeleteConfirm}
        deleteExpense={deleteExpense}
      />
    );
    fireEvent.click(screen.getByRole("button", { name: "Retreat" }));
    expect(setDeleteConfirm).toHaveBeenCalledWith(null);
    expect(deleteExpense).not.toHaveBeenCalled();
  });

  it("purges the expense", () => {
    const deleteExpense = vi.fn();
    render(
      <DeleteConfirmModal
        deleteConfirm={confirm}
        setDeleteConfirm={vi.fn()}
        deleteExpense={deleteExpense}
      />
    );
    fireEvent.click(screen.getByRole("button", { name: "Purge" }));
    expect(deleteExpense).toHaveBeenCalledTimes(1);
  });
});
