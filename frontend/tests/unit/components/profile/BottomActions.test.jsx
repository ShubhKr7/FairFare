// @vitest-environment jsdom

// =============================================================================
// frontend/tests/unit/components/profile/BottomActions.test.jsx
// -----------------------------------------------------------------------------
// Unit tests for the BottomActions component
// =============================================================================

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import BottomActions from "../../../../src/components/profile/BottomActions";

// Mock react-icons/fa used by BottomActions
vi.mock("react-icons/fa", () => ({
  FaSignOutAlt: () => <svg data-testid="fa-sign-out-alt" />,
}));

describe("BottomActions component", () => {
  const makeProps = (overrides = {}) => ({
    profile: { username: "testuser", upiId: "test@ybl", gender: "Male" },
    upiError: "",
    uploading: false,
    isUsernameAvailable: true,
    checkingUsername: false,
    handleSubmit: vi.fn(),
    handleSignOutConfirm: vi.fn(),
    navigate: vi.fn(),
    ...overrides,
  });

  let props;

  const renderComponent = (overrides = {}) => {
    props = makeProps(overrides);
    return render(<BottomActions {...props} />);
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("Rendering", () => {
    it("renders the submit, sign out and change-password buttons", () => {
      renderComponent();

      expect(screen.getByRole("button", { name: /update profile/i })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /sign out/i })).toBeInTheDocument();
      expect(screen.getByText("Change Password?")).toBeInTheDocument();
    });

    it("enables the submit button when everything is valid", () => {
      renderComponent();

      expect(screen.getByRole("button", { name: /update profile/i })).toBeEnabled();
    });

    it("shows the gender warning when gender is not selected", () => {
      renderComponent({ profile: { username: "testuser", upiId: "test@ybl", gender: "" } });

      expect(screen.getByText("⚠️ Select Gender to Unlock Exit")).toBeInTheDocument();
    });

    it("hides the gender warning when a gender is selected", () => {
      renderComponent();

      expect(screen.queryByText("⚠️ Select Gender to Unlock Exit")).not.toBeInTheDocument();
    });

    it("shows the processing state while uploading", () => {
      renderComponent({ uploading: true });

      expect(screen.getByText("Processing...")).toBeInTheDocument();
    });
  });

  describe("Submit button disabled states", () => {
    it("disables submit when uploading", () => {
      renderComponent({ uploading: true });

      expect(screen.getByRole("button", { name: /processing/i })).toBeDisabled();
    });

    it.each([
      ["missing upiId", { profile: { username: "testuser", upiId: "", gender: "Male" } }],
      ["upi error", { upiError: "Enter a valid UPI ID" }],
      ["missing gender", { profile: { username: "testuser", upiId: "test@ybl", gender: "" } }],
      ["username not available", { isUsernameAvailable: false }],
      ["username checking", { checkingUsername: true }],
    ])("disables submit when %s", (_label, overrides) => {
      renderComponent(overrides);

      expect(screen.getByRole("button", { name: /update profile/i })).toBeDisabled();
    });

    it("submits the profile form via the form attribute", () => {
      const { container } = renderComponent();

      const submitBtn = screen.getByRole("button", { name: /update profile/i });
      expect(submitBtn).toHaveAttribute("type", "submit");
      expect(submitBtn).toHaveAttribute("form", "profile-form");
      expect(container).toBeTruthy();
    });
  });

  describe("Interactions", () => {
    it("calls handleSignOutConfirm on the sign out button", () => {
      renderComponent();

      fireEvent.click(screen.getByRole("button", { name: /sign out/i }));

      expect(props.handleSignOutConfirm).toHaveBeenCalledTimes(1);
    });

    it("navigates to change-password on the 'Change Password?' button", () => {
      renderComponent();

      fireEvent.click(screen.getByText("Change Password?"));

      expect(props.navigate).toHaveBeenCalledWith("/change-password");
    });
  });
});
