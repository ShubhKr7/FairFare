// =============================================================================
// frontend/tests/unit/components/quick-add-expense-modal/SuccessOverlay.test.jsx
// Unit tests for the QuickAddExpenseModal SuccessOverlay component
// =============================================================================

// @vitest-environment jsdom

import { describe, it, expect, vi, afterEach, beforeEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";

import {
  SuccessOverlay,
} from "../../../../src/components/quick-add-expense-modal/SuccessOverlay";

describe("SuccessOverlay component (quick-add-expense-modal)", () => {
  beforeEach(() => vi.clearAllMocks());
  afterEach(() => {
    vi.restoreAllMocks();
    cleanup();
  });

  it("renders nothing when successOverlay is null", () => {
    const { container } = render(
      <SuccessOverlay successOverlay={null} mode="personal" />
    );
    expect(container.textContent).toBe("");
  });

  it("shows expense added message for personal mode", () => {
    render(
      <SuccessOverlay
        successOverlay={{ amount: 99.9, description: "Coffee" }}
        mode="personal"
      />
    );
    expect(screen.getByText("Expense Added! 🎉")).toBeInTheDocument();
    expect(screen.getByText("Personal expense tracked successfully")).toBeInTheDocument();
    expect(screen.getByText("₹99.90")).toBeInTheDocument();
    expect(screen.getByText("Coffee")).toBeInTheDocument();
  });

  it("shows expense added message for friends mode", () => {
    render(
      <SuccessOverlay
        successOverlay={{ amount: 500, description: "Dinner with friends" }}
        mode="friends"
      />
    );
    expect(screen.getByText("Expense Added! 🎉")).toBeInTheDocument();
    expect(screen.getByText("Shared expense recorded successfully")).toBeInTheDocument();
    expect(screen.getByText("₹500.00")).toBeInTheDocument();
    expect(screen.getByText("Dinner with friends")).toBeInTheDocument();
  });

  it("renders confetti particles", () => {
    const { container } = render(
      <SuccessOverlay
        successOverlay={{ amount: 1, description: "Test" }}
        mode="personal"
      />
    );
    const particles = container.querySelectorAll(
      "div.absolute.w-2.h-2.rounded-full"
    );
    expect(particles.length).toBe(10);
  });

  it("renders the checkmark SVG inside the circle", () => {
    const { container } = render(
      <SuccessOverlay
        successOverlay={{ amount: 1, description: "Test" }}
        mode="personal"
      />
    );
    const checkmarkCircle = container.querySelector("svg");
    expect(checkmarkCircle).toBeInTheDocument();
    const checkmarkPath = container.querySelector("svg path");
    expect(checkmarkPath).toBeInTheDocument();
    expect(checkmarkPath).toHaveAttribute("d", "M5 13l4 4L19 7");
  });

  it("rings animation rings", () => {
    const { container } = render(
      <SuccessOverlay
        successOverlay={{ amount: 1, description: "Test" }}
        mode="personal"
      />
    );
    const rings = container.querySelectorAll(
      "div.absolute.w-28.h-28.rounded-full.border"
    );
    expect(rings.length).toBe(3);
  });

  it("shows redirecting message", () => {
    render(
      <SuccessOverlay
        successOverlay={{ amount: 100, description: "Test" }}
        mode="personal"
      />
    );
    expect(screen.getByText("Redirecting to your expenses...")).toBeInTheDocument();
  });

  it("renders amount card with correct formatting", () => {
    render(
      <SuccessOverlay
        successOverlay={{ amount: 1234.56, description: "Test expense" }}
        mode="personal"
      />
    );
    expect(screen.getByText("₹1234.56")).toBeInTheDocument();
    expect(screen.getByText("Test expense")).toBeInTheDocument();
  });

  it("renders background glow effect", () => {
    const { container } = render(
      <SuccessOverlay
        successOverlay={{ amount: 1, description: "Test" }}
        mode="personal"
      />
    );
    const glow = container.querySelector("div.absolute.w-64.h-64.rounded-full.bg-emerald-500\\/15");
    expect(glow).toBeInTheDocument();
  });
});