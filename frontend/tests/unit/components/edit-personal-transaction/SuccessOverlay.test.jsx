// =============================================================================
// frontend/tests/unit/components/edit-personal-transaction/SuccessOverlay.test.jsx
// Unit tests for the SuccessOverlay component
// =============================================================================

// @vitest-environment jsdom

import { describe, it, expect, afterEach } from "vitest";
import React from "react";
import { render, screen, cleanup } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";

import { SuccessOverlay } from "../../../../src/components/edit-personal-transaction/SuccessOverlay";

describe("SuccessOverlay component (edit-personal-transaction)", () => {
  const form = {
    amount: "1500",
    description: "Groceries",
  };

  afterEach(() => cleanup());

  it("renders nothing when successOverlay is null", () => {
    render(<SuccessOverlay successOverlay={null} form={form} />);
    expect(screen.queryByText("Update Committed ⚡")).toBeNull();
    expect(screen.queryByText("Protocol encryption complete")).toBeNull();
  });

  it("renders the success overlay with the formatted amount and description", () => {
    render(<SuccessOverlay successOverlay={true} form={form} />);
    expect(screen.getByText("Update Committed ⚡")).toBeInTheDocument();
    expect(screen.getByText("Protocol encryption complete")).toBeInTheDocument();
    expect(screen.getByText("New Total Recorded")).toBeInTheDocument();
    expect(screen.getByText("₹1,500")).toBeInTheDocument();
    expect(screen.getByText('"Groceries"')).toBeInTheDocument();
  });

  it("renders the confetti particles and checkmark svg when visible", () => {
    const { container } = render(<SuccessOverlay successOverlay={true} form={form} />);
    // 20 confetti motion.divs + 4 structural motion.divs
    const divs = container.querySelectorAll("div");
    expect(divs.length).toBeGreaterThanOrEqual(24);
    // The checkmark svg is inside the emerald circle
    const svgs = container.querySelectorAll("svg");
    expect(svgs.length).toBeGreaterThanOrEqual(1);
  });
});
