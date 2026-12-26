// =============================================================================
// frontend/tests/unit/components/settings/BackNavigation.test.jsx
// -----------------------------------------------------------------------------
// Unit tests for the BackNavigation component
// =============================================================================

// @vitest-environment jsdom

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import BackNavigation from "../../../../src/components/settings/BackNavigation";

describe("BackNavigation component", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders with default navigate prop", () => {
    const mockNavigate = vi.fn();
    render(<BackNavigation navigate={mockNavigate} />);

    screen.getByRole("button", { name: /go back/i });
  });

  it("calls navigate(-1) on click", () => {
    const mockNavigate = vi.fn();
    render(<BackNavigation navigate={mockNavigate} />);

    const button = screen.getByRole("button", { name: /go back/i });
    fireEvent.click(button);

    expect(mockNavigate).toHaveBeenCalledWith(-1);
  });

  it("renders arrow-left icon", () => {
    render(<BackNavigation navigate={() => {}} />);

    expect(screen.getByTestId("arrow-left-icon")).toBeInTheDocument();
  });
});
