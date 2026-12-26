// =============================================================================
// frontend/tests/unit/components/settings/PinSetup.test.jsx
// -----------------------------------------------------------------------------
// Unit tests for the PinSetup component
// =============================================================================

// @vitest-environment jsdom

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import PinSetup from "../../../../src/components/settings/PinSetup";

// Mock framer-motion to avoid animation issues in tests
vi.mock("framer-motion", () => ({
  motion: {
    div: ({ children, ...props }) => <div {...props}>{children}</div>,
  },
  AnimatePresence: ({ children }) => children,
}));

// Mock lucide-react icons
vi.mock("lucide-react", () => ({
  KeyRound: () => <svg data-testid="key-icon" />,
  ChevronRight: () => <svg data-testid="chevron-icon" />,
}));

// Mock appLock utils
const mockAppLock = vi.hoisted(() => ({
  isPinSet: vi.fn(),
}));
vi.mock("../../../../src/utils/appLock", () => mockAppLock);

describe("PinSetup component", () => {
  const defaultProps = {
    lockEnabled: true,
    showPinSetup: false,
    setShowPinSetup: vi.fn(),
    pinInput: "",
    setPinInput: vi.fn(),
    lockBusy: false,
    handlePinSetup: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders the 'Set up PIN' row when showPinSetup is false and PIN is NOT set", () => {
    mockAppLock.isPinSet.mockReturnValue(false);
    render(<PinSetup {...defaultProps} />);

    expect(screen.getByText("Set up 4-digit PIN")).toBeInTheDocument();
    expect(screen.getByText("Set up PIN as backup authentication")).toBeInTheDocument();
    expect(screen.queryByPlaceholderText("PIN")).not.toBeInTheDocument();
  });

  it("renders the 'Change PIN' row when showPinSetup is false and PIN IS set", () => {
    mockAppLock.isPinSet.mockReturnValue(true);
    render(<PinSetup {...defaultProps} />);

    expect(screen.getByText("Change 4-digit PIN")).toBeInTheDocument();
    expect(screen.getByText("Change your backup PIN")).toBeInTheDocument();
  });

  it("opens PIN setup on clicking the row", () => {
    mockAppLock.isPinSet.mockReturnValue(false);
    render(<PinSetup {...defaultProps} />);
    fireEvent.click(screen.getByText("Set up 4-digit PIN"));
    expect(defaultProps.setShowPinSetup).toHaveBeenCalledWith(true);
  });

  it("is disabled when lockEnabled is false", () => {
    render(<PinSetup {...defaultProps} lockEnabled={false} />);
    const button = screen.getByRole("button");
    expect(button).toBeDisabled();
  });

  describe("when PIN input panel is visible", () => {
    const activeProps = { ...defaultProps, showPinSetup: true };

    it("renders 4 input fields", () => {
      render(<PinSetup {...activeProps} />);
      const inputs = screen.getAllByRole("textbox");
      expect(inputs).toHaveLength(4);
    });

    it("updates PIN on input and focuses next field", () => {
      const setPinInput = vi.fn();
      render(<PinSetup {...activeProps} setPinInput={setPinInput} />);

      const inputs = screen.getAllByRole("textbox");

      // Simulate typing '1' in first input
      fireEvent.change(inputs[0], { target: { value: "1" } });

      expect(setPinInput).toHaveBeenCalledWith("1");
      expect(inputs[1]).toHaveFocus();
    });

    it("does not focus next if it's the last input", () => {
      render(<PinSetup {...activeProps} pinInput="123" />);
      const inputs = screen.getAllByRole("textbox");

      inputs[3].focus();
      fireEvent.change(inputs[3], { target: { value: "4" } });
      expect(inputs[3]).toHaveFocus();
    });

    it("handles backspace to focus previous field", () => {
      render(<PinSetup {...activeProps} pinInput="12" />);
      const inputs = screen.getAllByRole("textbox");

      inputs[2].focus();
      fireEvent.keyDown(inputs[2], { key: "Backspace" });
      expect(inputs[1]).toHaveFocus();
    });

    it("handles Enter key to submit when PIN is complete", () => {
      const handlePinSetup = vi.fn();
      render(<PinSetup {...activeProps} pinInput="1234" handlePinSetup={handlePinSetup} />);

      const inputs = screen.getAllByRole("textbox");
      fireEvent.keyDown(inputs[3], { key: "Enter" });

      expect(handlePinSetup).toHaveBeenCalled();
    });

    it("does not submit on Enter if PIN is incomplete", () => {
      const handlePinSetup = vi.fn();
      render(<PinSetup {...activeProps} pinInput="123" handlePinSetup={handlePinSetup} />);

      const inputs = screen.getAllByRole("textbox");
      fireEvent.keyDown(inputs[2], { key: "Enter" });

      expect(handlePinSetup).not.toHaveBeenCalled();
    });

    it("selects text on focus", () => {
      render(<PinSetup {...activeProps} pinInput="1" />);
      const inputs = screen.getAllByRole("textbox");

      const spy = vi.spyOn(inputs[0], "select");
      fireEvent.focus(inputs[0]);
      expect(spy).toHaveBeenCalled();
    });

    it("closes setup on clicking Cancel", () => {
      const setShowPinSetup = vi.fn();
      render(<PinSetup {...activeProps} setShowPinSetup={setShowPinSetup} />);

      fireEvent.click(screen.getByText("Cancel"));
      expect(setShowPinSetup).toHaveBeenCalledWith(false);
    });

    it("submits on clicking Set PIN / Change PIN button", () => {
      mockAppLock.isPinSet.mockReturnValue(false);
      const handlePinSetup = vi.fn();
      render(<PinSetup {...activeProps} pinInput="1234" handlePinSetup={handlePinSetup} />);

      fireEvent.click(screen.getByText("Set PIN"));
      expect(handlePinSetup).toHaveBeenCalled();
    });

    it("shows 'Change PIN' button text when PIN is already set", () => {
      mockAppLock.isPinSet.mockReturnValue(true);
      render(<PinSetup {...activeProps} pinInput="1234" />);

      expect(screen.getByRole("button", { name: "Change PIN" })).toBeInTheDocument();
    });

    it("shows busy state when lockBusy is true", () => {
      mockAppLock.isPinSet.mockReturnValue(false);
      render(<PinSetup {...activeProps} pinInput="1234" lockBusy={true} />);

      expect(screen.getByRole("button", { name: "Setting up..." })).toBeDisabled();
    });

    it("shows 'Updating...' when lockBusy is true and PIN IS set", () => {
      mockAppLock.isPinSet.mockReturnValue(true);
      render(<PinSetup {...activeProps} pinInput="1234" lockBusy={true} />);

      expect(screen.getByRole("button", { name: "Updating..." })).toBeDisabled();
    });
  });
});
