// =============================================================================
// frontend/tests/unit/components/personal-expense/SuccessOverlay.test.jsx
// Unit tests for the personal-expense SuccessOverlay component
// =============================================================================

// @vitest-environment jsdom

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";

import {
  SuccessOverlay,
} from "../../../../src/components/personal-expense/SuccessOverlay";

describe("SuccessOverlay component (personal-expense)", () => {
  beforeEach(() => vi.clearAllMocks());
  afterEach(() => cleanup());

  it("renders nothing when successOverlay is null", () => {
    const { container } = render(
      <SuccessOverlay successOverlay={null} setSuccessOverlay={vi.fn()} />
    );
    expect(container.textContent).toBe("");
  });

  it("shows the add-expense copy when not an edit", () => {
    render(
      <SuccessOverlay
        successOverlay={{ amount: 99.9, description: "lunch", isEdit: false }}
        setSuccessOverlay={vi.fn()}
      />
    );
    expect(screen.getByText("Recorded! 💸")).toBeInTheDocument();
    expect(
      screen.getByText("Transaction added to your records")
    ).toBeInTheDocument();
    expect(screen.getByText("Amount Recorded")).toBeInTheDocument();
    expect(screen.getByText("₹99.90")).toBeInTheDocument();
    expect(screen.getByText("lunch")).toBeInTheDocument();
  });

  it("shows the edit copy when isEdit is true", () => {
    render(
      <SuccessOverlay
        successOverlay={{ amount: 5, isEdit: true }}
        setSuccessOverlay={vi.fn()}
      />
    );
    expect(screen.getByText("Updated! ✨")).toBeInTheDocument();
    expect(
      screen.getByText("Changes synchronized to ledger")
    ).toBeInTheDocument();
    expect(screen.getByText("Revised Amount")).toBeInTheDocument();
    expect(screen.getByText("₹5.00")).toBeInTheDocument();
    // No description provided -> description span absent
    expect(screen.queryByText(/lunch/i)).toBeNull();
  });

  it("dismisses when the overlay is clicked", () => {
    const setSuccessOverlay = vi.fn();
    const { container } = render(
      <SuccessOverlay
        successOverlay={{ amount: 1, isEdit: false }}
        setSuccessOverlay={setSuccessOverlay}
      />
    );
    fireEvent.click(container.querySelector("div"));
    expect(setSuccessOverlay).toHaveBeenCalledWith(null);
  });

  it("renders the eight particle dots", () => {
    const { container } = render(
      <SuccessOverlay
        successOverlay={{ amount: 1, isEdit: false }}
        setSuccessOverlay={vi.fn()}
      />
    );
    const particles = container.querySelectorAll(
      "div.absolute.w-2.h-2.rounded-full.bg-emerald-400"
    );
    expect(particles.length).toBe(8);
  });
});
