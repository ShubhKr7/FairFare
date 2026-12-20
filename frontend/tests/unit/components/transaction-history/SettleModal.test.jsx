// =============================================================================
// frontend/tests/unit/components/transaction-history/SettleModal.test.jsx
// Unit tests for the SettleModal component
// =============================================================================

// @vitest-environment jsdom

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import React from "react";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { SettleModal } from "../../../../src/components/transaction-history/SettleModal";

describe("SettleModal component", () => {
  const setShowConfirm = vi.fn();
  const handleConfirmYes = vi.fn();

  const renderModal = (overrides = {}) =>
    render(
      <SettleModal
        showConfirm={true}
        setShowConfirm={setShowConfirm}
        handleConfirmYes={handleConfirmYes}
        netBalance={100}
        friendName={{ username: "Asha" }}
        loading={false}
        {...overrides}
      />
    );

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it("renders nothing when showConfirm is false", () => {
    renderModal({ showConfirm: false });
    expect(screen.queryByText("Execute Settlement?")).toBeNull();
  });

  it("shows a positive balance preview with plus sign", () => {
    renderModal({ netBalance: 123.45 });
    expect(screen.getByText("Execute Settlement?")).toBeInTheDocument();
    expect(screen.getByText("+₹123.45")).toBeInTheDocument();
    expect(screen.getByText("Current Balance")).toBeInTheDocument();
    expect(screen.getByText("After Settlement")).toBeInTheDocument();
    expect(screen.getByText("₹0.00")).toBeInTheDocument();
  });

  it("shows a negative balance preview with minus sign", () => {
    renderModal({ netBalance: -55 });
    expect(screen.getByText("-₹55.00")).toBeInTheDocument();
  });

  it("shows the friend name in the description", () => {
    renderModal({ friendName: { username: "Ravi" } });
    expect(screen.getByText(/zero out all pending balances with/)).toBeInTheDocument();
    expect(screen.getByText("Ravi")).toBeInTheDocument();
  });

  it("closes when the backdrop is clicked", () => {
    renderModal();
    // The backdrop is the "absolute inset-0 z-50 ..." overlay (not the panel)
    const backdrop = document.querySelector('[class*="z-50"][class*="inset-0"]');
    fireEvent.click(backdrop);
    expect(setShowConfirm).toHaveBeenCalledWith(false);
  });

  it("closes when Cancel is clicked", () => {
    renderModal();
    fireEvent.click(screen.getByText("Cancel"));
    expect(setShowConfirm).toHaveBeenCalledWith(false);
  });

  it("calls handleConfirmYes when Settle All is clicked", () => {
    renderModal();
    fireEvent.click(screen.getByText("Settle All"));
    expect(handleConfirmYes).toHaveBeenCalledTimes(1);
  });

  it("disables Settle All while loading", () => {
    renderModal({ loading: true });
    expect(screen.getByText("Settle All")).toBeDisabled();
  });

  it("does not close on interaction with the inner panel", () => {
    renderModal();
    fireEvent.click(screen.getByText("Execute Settlement?"));
    expect(setShowConfirm).not.toHaveBeenCalled();
  });
});