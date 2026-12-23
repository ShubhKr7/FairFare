// =============================================================================
// frontend/tests/unit/components/edit-personal-transaction/Header.test.jsx
// Unit tests for the Header component (back button + title)
// =============================================================================

// @vitest-environment jsdom

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import React from "react";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";

vi.mock("lucide-react", () => ({
  ArrowLeft: () => React.createElement("svg", { "data-testid": "arrow-left-icon" }),
}));

import { Header } from "../../../../src/components/edit-personal-transaction/Header";

describe("Header component (edit-personal-transaction)", () => {
  const navigate = vi.fn();

  beforeEach(() => vi.clearAllMocks());
  afterEach(() => cleanup());

  it("renders the title and subtitle", () => {
    render(<Header navigate={navigate} />);
    expect(screen.getByText("Edit Transaction")).toBeInTheDocument();
    expect(screen.getByText("Personal Record")).toBeInTheDocument();
  });

  it("renders the back button with the arrow icon", () => {
    render(<Header navigate={navigate} />);
    expect(screen.getByTestId("arrow-left-icon")).toBeInTheDocument();
  });

  it("calls navigate(-1) when the back button is clicked", () => {
    render(<Header navigate={navigate} />);
    const backButton = screen.getAllByRole("button")[0];
    fireEvent.click(backButton);
    expect(navigate).toHaveBeenCalledWith(-1);
  });
});
