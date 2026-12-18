// @vitest-environment jsdom

// =============================================================================
// frontend/tests/unit/components/profile/HeaderSection.test.jsx
// -----------------------------------------------------------------------------
// Unit tests for the HeaderSection component
// =============================================================================

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import HeaderSection from "../../../../src/components/profile/HeaderSection";

// Mock lucide-react icons used by HeaderSection
vi.mock("lucide-react", () => ({
  ArrowLeft: () => <svg data-testid="arrow-left-icon" />,
  Share2: () => <svg data-testid="share-icon" />,
  Crown: () => <svg data-testid="crown-icon" />,
}));

describe("HeaderSection component", () => {
  const makeProps = (overrides = {}) => ({
    user: { _id: "user_123", username: "testuser", gender: "Male" },
    navigate: vi.fn(),
    handleShareProfile: vi.fn(),
    ...overrides,
  });

  let props;

  const renderComponent = (overrides = {}) => {
    props = makeProps(overrides);
    return render(<HeaderSection {...props} />);
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("When gender is selected", () => {
    it("renders the back and share buttons", () => {
      renderComponent();

      expect(screen.getByTestId("arrow-left-icon")).toBeInTheDocument();
      expect(screen.getByTestId("share-icon")).toBeInTheDocument();
    });

    it("does not show the gender warning", () => {
      renderComponent();

      expect(
        screen.queryByText("Please select Gender & Update Profile to exit")
      ).not.toBeInTheDocument();
    });

    it("navigates back on the back button", () => {
      renderComponent();

      fireEvent.click(screen.getByTestId("arrow-left-icon").closest("button"));

      expect(props.navigate).toHaveBeenCalledWith(-1);
    });

    it("calls handleShareProfile on the share button", () => {
      renderComponent();

      fireEvent.click(screen.getByTestId("share-icon").closest("button"));

      expect(props.handleShareProfile).toHaveBeenCalledTimes(1);
    });
  });

  describe("When no gender is selected", () => {
    it("shows the gender warning message", () => {
      renderComponent({ user: { _id: "user_123", username: "testuser", gender: "" } });

      expect(
        screen.getByText("Please select Gender & Update Profile to exit")
      ).toBeInTheDocument();
    });

    it("does not render the back or share buttons", () => {
      renderComponent({ user: { _id: "user_123", username: "testuser", gender: "" } });

      expect(screen.queryByTestId("arrow-left-icon")).not.toBeInTheDocument();
      expect(screen.queryByTestId("share-icon")).not.toBeInTheDocument();
    });

    it("shows the warning when user is null", () => {
      renderComponent({ user: null });

      expect(
        screen.getByText("Please select Gender & Update Profile to exit")
      ).toBeInTheDocument();
    });

    it("shows the warning when user is undefined", () => {
      renderComponent({ user: undefined });

      expect(
        screen.getByText("Please select Gender & Update Profile to exit")
      ).toBeInTheDocument();
    });
  });
});
