// =============================================================================
// frontend/tests/unit/components/settings/SessionSection.test.jsx
// -----------------------------------------------------------------------------
// Unit tests for the SessionSection component
// =============================================================================

// @vitest-environment jsdom

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import React from "react";
import { render, screen } from "@testing-library/react";
import SessionSection from "../../../../src/components/settings/SessionSection";

describe("SessionSection component", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders Sign Out SettingRow (danger)", () => {
    const mockSetShowSignOutConfirm = vi.fn();
    render(
      <SessionSection
        setShowSignOutConfirm={mockSetShowSignOutConfirm}
      />
    );

    expect(screen.getByRole("button", { name: /Sign Out/i })).toBeInTheDocument();
  });

  it("clicking Sign Out opens the confirm modal", () => {
    const mockSetShowSignOutConfirm = vi.fn();
    render(
      <SessionSection
        setShowSignOutConfirm={mockSetShowSignOutConfirm}
      />
    );

    screen.getByRole("button", { name: /Sign Out/i }).click();
    expect(mockSetShowSignOutConfirm).toHaveBeenCalledWith(true);
  });
});
