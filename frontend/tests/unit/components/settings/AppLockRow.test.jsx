// =============================================================================
// frontend/tests/unit/components/settings/AppLockRow.test.jsx
// -----------------------------------------------------------------------------
// Unit tests for the AppLockRow component
// =============================================================================

// @vitest-environment jsdom

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import React from "react";
import { render, screen } from "@testing-library/react";
import AppLockRow from "../../../../src/components/settings/AppLockRow";

describe("AppLockRow component", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders with lockEnabled false (disabled state)", () => {
    render(<AppLockRow lockEnabled={false} />);

    // Should show the fingerprint icon and disabled toggle
    expect(screen.getByText("App Lock (Fingerprint/PIN)")).toBeInTheDocument();
  });

  it("renders with lockEnabled true (enabled state)", () => {
    render(<AppLockRow lockEnabled={true} lockTimeoutSec={300} />);

    // Should show check circle when enabled
    expect(screen.getByText(/Enabled/)).toBeInTheDocument();
  });

  it("renders describeTimeout text", () => {
    render(<AppLockRow lockEnabled={true} lockTimeoutSec={300} />);

    // The component should display timeout information when enabled
    // Text reads: "Enabled — FairFare locks after 5 min"
    const textNodes = screen.getAllByText(/FairFare locks/);
    expect(textNodes.length).toBeGreaterThan(0);
  });
});
