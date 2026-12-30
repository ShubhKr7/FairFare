// @vitest-environment jsdom
// =============================================================================
// tests/unit/components/signup/BackButton.test.jsx
// -----------------------------------------------------------------------------
// Floating home button. Uses its own useNavigate instance (mocked here) so
// the page can stay logic-free.
// =============================================================================

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";

const navigateMock = vi.fn();

vi.mock("react-router-dom", () => ({
  useNavigate: () => navigateMock,
}));

vi.mock("react-icons/fa", () => ({
  FaHome: () => React.createElement("svg", { "data-testid": "fa-home-icon" }),
}));

import { BackButton } from "../../../../src/components/signup/BackButton";

describe("BackButton", () => {
  beforeEach(() => {
    navigateMock.mockClear();
  });

  afterEach(() => {
    navigateMock.mockReset();
  });

  it("renders the Home button with its icon", () => {
    render(<BackButton />);

    expect(screen.getByText("Home")).toBeInTheDocument();
    expect(screen.getByTestId("fa-home-icon")).toBeInTheDocument();
    const button = screen.getByRole("button");
    expect(button).toBeInTheDocument();
  });

  it("navigates to the landing page on click", () => {
    render(<BackButton />);

    fireEvent.click(screen.getByRole("button"));

    expect(navigateMock).toHaveBeenCalledTimes(1);
    expect(navigateMock).toHaveBeenCalledWith("/");
  });
});
