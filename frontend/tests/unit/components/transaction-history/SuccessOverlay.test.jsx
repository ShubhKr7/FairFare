// =============================================================================
// frontend/tests/unit/components/transaction-history/SuccessOverlay.test.jsx
// Unit tests for the SuccessOverlay component
// =============================================================================

// @vitest-environment jsdom

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import React from "react";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { SuccessOverlay } from "../../../../src/components/transaction-history/SuccessOverlay";

describe("SuccessOverlay component", () => {
  const setSuccessOverlay = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it("renders nothing when successOverlay is null", () => {
    render(<SuccessOverlay successOverlay={null} setSuccessOverlay={setSuccessOverlay} />);
    expect(screen.queryByText("Payment Recorded!")).toBeNull();
    expect(screen.queryByText("All Settled! 🎉")).toBeNull();
  });

  it("renders the paid overlay with a minus sign", () => {
    render(
      <SuccessOverlay
        successOverlay={{ type: "paid", amount: 99.99 }}
        setSuccessOverlay={setSuccessOverlay}
      />
    );
    expect(screen.getByText("Payment Recorded!")).toBeInTheDocument();
    expect(screen.getByText("-₹99.99")).toBeInTheDocument();
    expect(screen.getByText("Tap anywhere to dismiss")).toBeInTheDocument();
  });

  it("renders the received overlay with a plus sign", () => {
    render(
      <SuccessOverlay
        successOverlay={{ type: "received", amount: 500 }}
        setSuccessOverlay={setSuccessOverlay}
      />
    );
    expect(screen.getByText("Receipt Recorded!")).toBeInTheDocument();
    expect(screen.getByText("+₹500.00")).toBeInTheDocument();
  });

  it("dismisses when the paid overlay is clicked", () => {
    render(
      <SuccessOverlay
        successOverlay={{ type: "paid", amount: 10 }}
        setSuccessOverlay={setSuccessOverlay}
      />
    );
    fireEvent.click(screen.getByText("Payment Recorded!"));
    expect(setSuccessOverlay).toHaveBeenCalledWith(null);
  });

  it("renders the settled overlay with the cleared amount", () => {
    render(
      <SuccessOverlay
        successOverlay={{ type: "settled", amount: 75.5 }}
        setSuccessOverlay={setSuccessOverlay}
        friendName={{ username: "Asha" }}
      />
    );
    expect(screen.getByText("All Settled! 🎉")).toBeInTheDocument();
    expect(screen.getByText("₹75.50")).toBeInTheDocument();
    expect(screen.getByText("Amount Cleared")).toBeInTheDocument();
    expect(screen.getByText("New Balance")).toBeInTheDocument();
    // "Balance with Asha is clear" - Asha is a standalone <span>; "is clear" is a text fragment
    expect(screen.getByText("Asha")).toBeInTheDocument();
    expect(screen.getByText(/is clear/)).toBeInTheDocument();
  });

  it("falls back to 'friend' when friendName is missing on the settled overlay", () => {
    render(
      <SuccessOverlay
        successOverlay={{ type: "settled", amount: 10 }}
        setSuccessOverlay={setSuccessOverlay}
      />
    );
    expect(screen.getByText("friend")).toBeInTheDocument();
  });

  it("dismisses when the settled overlay is clicked", () => {
    render(
      <SuccessOverlay
        successOverlay={{ type: "settled", amount: 10 }}
        setSuccessOverlay={setSuccessOverlay}
      />
    );
    fireEvent.click(screen.getByText("All Settled! 🎉"));
    expect(setSuccessOverlay).toHaveBeenCalledWith(null);
  });
});