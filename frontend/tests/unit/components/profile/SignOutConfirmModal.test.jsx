// @vitest-environment jsdom

// =============================================================================
// frontend/tests/unit/components/profile/SignOutConfirmModal.test.jsx
// -----------------------------------------------------------------------------
// Unit tests for the SignOutConfirmModal component
// =============================================================================

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import SignOutConfirmModal from "../../../../src/components/profile/SignOutConfirmModal";

// Mock react-icons/fa used by SignOutConfirmModal
vi.mock("react-icons/fa", () => ({
  FaSignOutAlt: () => <svg data-testid="fa-sign-out-alt" />,
}));

describe("SignOutConfirmModal component", () => {
  const makeProps = (overrides = {}) => ({
    showSignOutConfirm: false,
    setShowSignOutConfirm: vi.fn(),
    handleSignOutConfirm: vi.fn(),
    ...overrides,
  });

  let props;

  const renderComponent = (overrides = {}) => {
    props = makeProps(overrides);
    return render(<SignOutConfirmModal {...props} />);
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("Rendering", () => {
    it("does not render the modal when showSignOutConfirm is false", () => {
      renderComponent({ showSignOutConfirm: false });

      expect(screen.queryByText("Confirm Sign Out")).not.toBeInTheDocument();
    });

    it("renders the modal content when showSignOutConfirm is true", () => {
      renderComponent({ showSignOutConfirm: true });

      expect(screen.getByText("Confirm Sign Out")).toBeInTheDocument();
      expect(
        screen.getByText("Are you sure you want to sign out of your account?")
      ).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /cancel/i })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /sign out/i })).toBeInTheDocument();
    });
  });

  describe("Interactions", () => {
    it("closes the modal when cancel is clicked", () => {
      renderComponent({ showSignOutConfirm: true });

      fireEvent.click(screen.getByRole("button", { name: /cancel/i }));

      expect(props.setShowSignOutConfirm).toHaveBeenCalledWith(false);
    });

    it("calls handleSignOutConfirm when the sign out button is clicked", () => {
      renderComponent({ showSignOutConfirm: true });

      fireEvent.click(screen.getByRole("button", { name: /sign out/i }));

      expect(props.handleSignOutConfirm).toHaveBeenCalledTimes(1);
    });

    it("cancel button does not trigger handleSignOutConfirm", () => {
      renderComponent({ showSignOutConfirm: true });

      fireEvent.click(screen.getByRole("button", { name: /cancel/i }));

      expect(props.handleSignOutConfirm).not.toHaveBeenCalled();
    });

    it("sign out button does not close the modal itself", () => {
      renderComponent({ showSignOutConfirm: true });

      fireEvent.click(screen.getByRole("button", { name: /sign out/i }));

      expect(props.setShowSignOutConfirm).not.toHaveBeenCalled();
    });
  });
});
