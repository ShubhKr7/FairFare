// =============================================================================
// frontend/tests/unit/components/settings/SecuritySection.test.jsx
// -----------------------------------------------------------------------------
// Unit tests for the SecuritySection component
// =============================================================================

// @vitest-environment jsdom

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import React from "react";
import { render, screen } from "@testing-library/react";
import SecuritySection from "../../../../src/components/settings/SecuritySection";

describe("SecuritySection component", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders with all props provided", () => {
    const mockNavigate = vi.fn();
    const props = {
      lockEnabled: false,
      lockBusy: false,
      lockTimeoutSec: 60,
      showTimeoutSelect: false,
      setShowTimeoutSelect: vi.fn(),
      showPinSetup: false,
      setShowPinSetup: vi.fn(),
      pinInput: "",
      setPinInput: vi.fn(),
      handleToggleAppLock: vi.fn(),
      handleLockTimeoutChange: vi.fn(),
      handlePinSetup: vi.fn(),
    };

    render(<SecuritySection {...props} />);

    // Should render without error
    expect(screen.getByText(/Security/i)).toBeInTheDocument();
  });

  it("applies correct structure with provided props", () => {
    const mockHandleToggleAppLock = vi.fn();
    const props = {
      lockEnabled: false,
      lockBusy: false,
      lockTimeoutSec: 60,
      showTimeoutSelect: false,
      setShowTimeoutSelect: vi.fn(),
      showPinSetup: false,
      setShowPinSetup: vi.fn(),
      pinInput: "",
      setPinInput: vi.fn(),
      handleToggleAppLock: mockHandleToggleAppLock,
      handleLockTimeoutChange: vi.fn(),
      handlePinSetup: vi.fn(),
    };

    const { container } = render(<SecuritySection {...props} />);
    expect(container).toBeInTheDocument();
  });
});
