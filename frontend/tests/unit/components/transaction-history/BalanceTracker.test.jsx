// =============================================================================
// frontend/tests/unit/components/transaction-history/BalanceTracker.test.jsx
// Unit tests for the BalanceTracker component
// =============================================================================

// @vitest-environment jsdom

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import React from "react";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import BalanceTracker from "../../../../src/components/transaction-history/BalanceTracker";

describe("BalanceTracker component", () => {
  const handleShareBalance = vi.fn();
  const getBalanceDisplay = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  const renderTracker = (overrides = {}) =>
    render(
      <BalanceTracker
        netBalance={0}
        loading={false}
        handleShareBalance={handleShareBalance}
        getBalanceDisplay={getBalanceDisplay}
        {...overrides}
      />
    );

  it("renders the Net label", () => {
    renderTracker();
    expect(screen.getByText("Net")).toBeInTheDocument();
  });

  it("renders a positive balance with plus sign and 'to collect'", () => {
    renderTracker({ netBalance: 125.5 });
    const value = screen.getByText("+₹125.50");
    expect(value).toBeInTheDocument();
    expect(value.className).toContain("text-emerald-400");
    expect(screen.getByText("to collect")).toBeInTheDocument();
  });

  it("renders a zero balance with plus sign and 'to collect'", () => {
    renderTracker({ netBalance: 0 });
    expect(screen.getByText("+₹0.00")).toBeInTheDocument();
    expect(screen.getByText("to collect")).toBeInTheDocument();
  });

  it("renders a negative balance with minus sign and 'to pay'", () => {
    renderTracker({ netBalance: -80.125 });
    const value = screen.getByText("-₹80.13");
    expect(value).toBeInTheDocument();
    expect(value.className).toContain("text-rose-400");
    expect(screen.getByText("to pay")).toBeInTheDocument();
  });

  it("calls handleShareBalance when the share button is clicked", () => {
    renderTracker();
    fireEvent.click(screen.getByTitle("Share Balance"));
    expect(handleShareBalance).toHaveBeenCalledTimes(1);
  });

  it("renders the share icon from the mocked FaShareAlt", () => {
    renderTracker();
    expect(screen.getByTestId("fa-share-icon")).toBeInTheDocument();
  });
});
