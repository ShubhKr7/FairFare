// =============================================================================
// frontend/tests/unit/components/transaction-history/PaidModal.test.jsx
// Unit tests for the PaidModal component
// =============================================================================

// @vitest-environment jsdom

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import React from "react";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { PaidModal } from "../../../../src/components/transaction-history/PaidModal";

describe("PaidModal component", () => {
  const setShowPaidConfirm = vi.fn();
  const handlePaid = vi.fn();

  const renderModal = (overrides = {}) =>
    render(
      <PaidModal
        showPaidConfirm={true}
        setShowPaidConfirm={setShowPaidConfirm}
        amount={50}
        text="lunch"
        friendName={{ username: "Asha" }}
        loading={false}
        handlePaid={handlePaid}
        {...overrides}
      />
    );

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it("renders nothing when showPaidConfirm is false", () => {
    renderModal({ showPaidConfirm: false });
    expect(screen.queryByText("Confirm Payment?")).toBeNull();
  });

  it("shows the amount and friend name when visible", () => {
    renderModal();
    expect(screen.getByText("Confirm Payment?")).toBeInTheDocument();
    expect(screen.getByText(/you paid ₹50/)).toBeInTheDocument();
    expect(screen.getAllByText("Asha")).toHaveLength(2);
  });

  it("shows the note text", () => {
    renderModal({ amount: 10, text: "dinner split" });
    expect(screen.getByText(/dinner split/)).toBeInTheDocument();
  });

  it("shows the absolute amount for negative values", () => {
    renderModal({ amount: -25.5, text: "" });
    expect(screen.getByText(/you paid ₹25.5/)).toBeInTheDocument();
  });

  it("closes when the backdrop is clicked", () => {
    renderModal();
    const overlay = document.querySelector('[class*="z-50"][class*="absolute"]');
    fireEvent.click(overlay);
    expect(setShowPaidConfirm).toHaveBeenCalledWith(false);
  });

  it("closes when Cancel is clicked", () => {
    renderModal();
    fireEvent.click(screen.getByText("Cancel"));
    expect(setShowPaidConfirm).toHaveBeenCalledWith(false);
  });

  it("calls handlePaid when Confirm Payment is clicked", () => {
    renderModal();
    fireEvent.click(screen.getByText("Confirm Payment"));
    expect(handlePaid).toHaveBeenCalledTimes(1);
  });

  it("disables the confirm button while loading", () => {
    renderModal({ loading: true });
    expect(screen.getByText("Confirm Payment")).toBeDisabled();
  });

  it("does not close on interaction with the inner panel", () => {
    renderModal();
    fireEvent.click(screen.getByText("Confirm Payment?"));
    expect(setShowPaidConfirm).not.toHaveBeenCalled();
  });
});