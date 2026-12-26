// =============================================================================
// frontend/tests/unit/components/settings/TimeoutSelector.test.jsx
// -----------------------------------------------------------------------------
// Unit tests for the TimeoutSelector component
// =============================================================================

// @vitest-environment jsdom

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import React from "react";
import { render, screen } from "@testing-library/react";
import TimeoutSelector from "../../../../src/components/settings/TimeoutSelector";

describe("TimeoutSelector component", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders when showTimeoutSelect is true", () => {
    const mockSetShowTimeoutSelect = vi.fn();
    render(
      <TimeoutSelector
        showTimeoutSelect={true}
        setShowTimeoutSelect={mockSetShowTimeoutSelect}
        lockTimeoutSec={60}
      />
    );

    expect(screen.getByText(/Lock after/i)).toBeInTheDocument();
  });

  it("renders Lock after SettingRow", () => {
    const mockSetShowTimeoutSelect = vi.fn();
    render(
      <TimeoutSelector
        showTimeoutSelect={true}
        setShowTimeoutSelect={mockSetShowTimeoutSelect}
        lockTimeoutSec={60}
      />
    );

    const lockAfterRow = screen.getByRole("button", { name: /Lock after/i });
    expect(lockAfterRow).toBeInTheDocument();
  });

  it("applies correct structure", () => {
    const mockSetShowTimeoutSelect = vi.fn();
    render(
      <TimeoutSelector
        showTimeoutSelect={false}
        setShowTimeoutSelect={mockSetShowTimeoutSelect}
        lockTimeoutSec={60}
      />
    );

    // Should still render the row even when collapsed
    expect(screen.getByRole("button", { name: /Lock after/i })).toBeInTheDocument();
  });
});
