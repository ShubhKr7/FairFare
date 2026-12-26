// @vitest-environment jsdom
// =============================================================================
// tests/unit/components/login/BackButton.test.jsx
// -----------------------------------------------------------------------------
// The floating home button: navigates back to the landing page.
// =============================================================================

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";

// ---------------------------------------------------------------------------
// Module mocks
// ---------------------------------------------------------------------------
const navigateMock = vi.fn();

vi.mock("react-router-dom", () => ({
  useNavigate: () => navigateMock,
}));

// FaHome is not covered by the global react-icons/fa mock in tests/setup.js,
// so provide a local mock for this file only.
vi.mock("react-icons/fa", () => ({
  FaHome: (props) =>
    React.createElement("svg", { "data-testid": "fa-home-icon", ...props }),
}));

// ---------------------------------------------------------------------------
// Imports (after mocks are declared)
// ---------------------------------------------------------------------------
import { BackButton } from "../../../../src/components/login/BackButton";

// ---------------------------------------------------------------------------
// Suite
// ---------------------------------------------------------------------------
describe("BackButton", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders the home icon and the Back label", () => {
    render(<BackButton />);

    const button = screen.getByText("Back");
    expect(button.closest("button")).toBeInTheDocument();
    expect(button).toHaveClass("text-sm");
  });

  it("navigates to the landing page when clicked", () => {
    render(<BackButton />);

    fireEvent.click(screen.getByText("Back").closest("button"));

    expect(navigateMock).toHaveBeenCalledTimes(1);
    expect(navigateMock).toHaveBeenCalledWith("/");
  });
});
