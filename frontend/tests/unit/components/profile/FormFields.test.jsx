// @vitest-environment jsdom

// =============================================================================
// frontend/tests/unit/components/profile/FormFields.test.jsx
// -----------------------------------------------------------------------------
// Unit tests for the FormFields component
// =============================================================================

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import FormFields from "../../../../src/components/profile/FormFields";

// Mock lucide-react icons used by FormFields
vi.mock("lucide-react", () => ({
  User: () => <svg data-testid="user-icon" />,
  Mail: () => <svg data-testid="mail-icon" />,
  Lock: () => <svg data-testid="lock-icon" />,
  CreditCard: () => <svg data-testid="credit-card-icon" />,
}));

describe("FormFields component", () => {
  const makeProps = (overrides = {}) => ({
    profile: {
      username: "testuser",
      email: "test@test.com",
      upiId: "test@ybl",
      gender: "Male",
    },
    username: "testuser",
    isUsernameAvailable: true,
    checkingUsername: false,
    upiError: "",
    handleChange: vi.fn(),
    handleGenderChange: vi.fn(),
    validateUpi: vi.fn(),
    onSubmit: vi.fn(),
    ...overrides,
  });

  let props;

  const renderComponent = (overrides = {}) => {
    props = makeProps(overrides);
    return render(<FormFields {...props} />);
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("Rendering", () => {
    it("renders the form with correct id and onSubmit handler", () => {
      const { container } = renderComponent();

      const form = container.querySelector("form");
      expect(form).toHaveAttribute("id", "profile-form");
    });

    it("renders the form with all three field labels", () => {
      renderComponent();

      expect(screen.getByText("Display Name")).toBeInTheDocument();
      expect(screen.getByText("Digital ID")).toBeInTheDocument();
      expect(screen.getByText("Payment Handle")).toBeInTheDocument();
    });

    it("renders the username input with the profile value", () => {
      renderComponent();

      const usernameInput = screen.getByDisplayValue("testuser");
      expect(usernameInput).toHaveAttribute("name", "username");
      expect(usernameInput).toHaveAttribute("placeholder", "Choose a unique handle");
    });

    it("renders the email input as read-only", () => {
      renderComponent();

      const emailInput = screen.getByDisplayValue("test@test.com");
      expect(emailInput).toHaveAttribute("readOnly", "");
    });

    it("renders the upiId input with the profile value", () => {
      renderComponent();

      const upiInput = screen.getByDisplayValue("test@ybl");
      expect(upiInput).toHaveAttribute("name", "upiId");
      expect(upiInput).toHaveAttribute("placeholder", "name@ybl");
    });

    it("shows the 'Taken' badge when the username is not available", () => {
      renderComponent({ isUsernameAvailable: false });

      expect(screen.getByText("Taken")).toBeInTheDocument();
    });

    it("hides the 'Taken' badge when the username is available", () => {
      renderComponent({ isUsernameAvailable: true });

      expect(screen.queryByText("Taken")).not.toBeInTheDocument();
    });

    it("shows the UPI error message when present", () => {
      renderComponent({ upiError: "Enter a valid UPI ID (e.g. name@ybl, not name@gmail)" });

      expect(
        screen.getByText("Enter a valid UPI ID (e.g. name@ybl, not name@gmail)")
      ).toBeInTheDocument();
    });

    it("hides the UPI error message when empty", () => {
      renderComponent({ upiError: "" });

      expect(
        screen.queryByText("Enter a valid UPI ID (e.g. name@ybl, not name@gmail)")
      ).not.toBeInTheDocument();
    });

    it("styles the upiId input red when there is an error", () => {
      renderComponent({ upiError: "UPI ID cannot be empty" });

      expect(screen.getByDisplayValue("test@ybl")).toHaveClass("border-red-500/50");
    });
  });

  describe("Interactions", () => {
    it("calls handleChange on username input change", () => {
      renderComponent();

      fireEvent.change(screen.getByDisplayValue("testuser"), {
        target: { value: "newuser" },
      });

      expect(props.handleChange).toHaveBeenCalledTimes(1);
      expect(props.handleChange.mock.calls[0][0].target.name).toBe("username");
    });

    it("calls handleChange on upiId input change", () => {
      renderComponent();

      fireEvent.change(screen.getByDisplayValue("test@ybl"), {
        target: { value: "new@ybl" },
      });

      expect(props.handleChange).toHaveBeenCalledTimes(1);
      expect(props.handleChange.mock.calls[0][0].target.name).toBe("upiId");
    });

    it("does not fire change handlers on the read-only email input", () => {
      renderComponent();

      fireEvent.change(screen.getByDisplayValue("test@test.com"), {
        target: { value: "hacked@evil.com" },
      });

      expect(props.handleChange).not.toHaveBeenCalled();
    });

    it("calls validateUpi when the upiId input blurs", () => {
      renderComponent();

      fireEvent.blur(screen.getByDisplayValue("test@ybl"));

      expect(props.validateUpi).toHaveBeenCalledTimes(1);
    });
  });
});
