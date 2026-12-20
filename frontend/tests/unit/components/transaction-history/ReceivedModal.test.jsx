// =============================================================================
// frontend/tests/unit/components/transaction-history/ReceivedModal.test.jsx
// Unit tests for the ReceivedModal component
// =============================================================================

// @vitest-environment jsdom

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import React from "react";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { ReceivedModal } from "../../../../src/components/transaction-history/ReceivedModal";

describe("ReceivedModal component", () => {
  const setShowReceivedConfirm = vi.fn();
  const handleReceived = vi.fn();

  const renderModal = (overrides = {}) =>
    render(
      <ReceivedModal
        showReceivedConfirm={true}
        amount={75}
        text="refund"
        friendName={{ username: "Ravi" }}
        handleReceived={handleReceived}
        setShowReceivedConfirm={setShowReceivedConfirm}
        {...overrides}
      />
    );

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it("renders nothing when showReceivedConfirm is false", () => {
    renderModal({ showReceivedConfirm: false });
    expect(screen.queryByText("Confirm Receipt?")).toBeNull();
  });

  it("shows the amount and friend name when visible", () => {
    renderModal();
    expect(screen.getByText("Confirm Receipt?")).toBeInTheDocument();
    expect(screen.getByText(/you received ₹75/)).toBeInTheDocument();
    expect(screen.getAllByText("Ravi")).toHaveLength(2);
  });

  it("falls back to 'Friend' when friendName is missing", () => {
    renderModal({ friendName: undefined });
    // "Friend" appears in two <strong> elements: "from Friend." and "on behalf of Friend."
    expect(screen.getAllByText("Friend")).toHaveLength(2);
  });

  it("shows the note and the effect text", () => {
    renderModal({ text: "returned shoes", amount: -30 });
    expect(screen.getByText(/returned shoes/)).toBeInTheDocument();
    expect(screen.getByText(/increase your balance by ₹30/)).toBeInTheDocument();
  });

  it("closes when the backdrop is clicked", () => {
    renderModal();
    const overlay = document.querySelector('[class*="z-50"][class*="absolute"]');
    fireEvent.click(overlay);
    expect(setShowReceivedConfirm).toHaveBeenCalledWith(false);
  });

  it("closes when Cancel is clicked", () => {
    renderModal();
    fireEvent.click(screen.getByText("Cancel"));
    expect(setShowReceivedConfirm).toHaveBeenCalledWith(false);
  });

  it("calls handleReceived when Confirm Receipt is clicked", () => {
    renderModal();
    fireEvent.click(screen.getByText("Confirm Receipt"));
    expect(handleReceived).toHaveBeenCalledTimes(1);
  });

  it("does not close on interaction with the inner panel", () => {
    renderModal();
    fireEvent.click(screen.getByText("Confirm Receipt?"));
    expect(setShowReceivedConfirm).not.toHaveBeenCalled();
  });
});