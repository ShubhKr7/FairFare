// =============================================================================
// frontend/tests/unit/components/settings/SettingRow.test.jsx
// -----------------------------------------------------------------------------
// Unit tests for the SettingRow component
// =============================================================================

// @vitest-environment jsdom

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import React from "react";
import { render, screen } from "@testing-library/react";
import SettingRow from "../../../../src/components/settings/SettingRow";

// TestIcon used as the icon prop for SettingRow
// Note: Using a simple function component instead of forwardRef to avoid
// React processing issues when passed as a prop and rendered via <Icon className="..." />
const TestIcon = ({ className }) => (
  <svg data-testid="test-icon" className={className} />
);

describe("SettingRow component", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders with default props (primary action)", () => {
    render(
      <SettingRow
        icon={TestIcon}
        title="Test Title"
        onClick={() => {}}
      />
    );

    expect(screen.getByRole("button", { name: "Test Title" })).toBeInTheDocument();
  });

  it("renders with danger prop", () => {
    render(
      <SettingRow
        icon={TestIcon}
        title="Delete Item"
        onClick={() => {}}
        danger
      />
    );

    const button = screen.getByRole("button", { name: "Delete Item" });
    expect(button).toHaveClass("border-red-500/15");
    expect(button).toHaveClass("hover:bg-red-500/10");
  });

  it("renders with disabled prop", () => {
    render(
      <SettingRow
        icon={TestIcon}
        title="Disabled Item"
        onClick={() => {}}
        disabled
      />
    );

    const button = screen.getByRole("button", { name: "Disabled Item" });
    expect(button).toBeDisabled();
    expect(button).toHaveClass("opacity-60");
    expect(button).toHaveClass("cursor-not-allowed");
  });

  it("renders with right icon (chevron)", () => {
    render(
      <SettingRow
        icon={TestIcon}
        title="Test Item"
        onClick={() => {}}
      />
    );

    expect(screen.getByTestId("chevron-right-icon")).toBeInTheDocument();
  });

  it("renders with subtitle", () => {
    render(
      <SettingRow
        icon={TestIcon}
        title="Main Title"
        subtitle="Secondary info"
        onClick={() => {}}
      />
    );

    expect(screen.getByText("Main Title")).toBeInTheDocument();
    expect(screen.getByText("Secondary info")).toBeInTheDocument();
  });

  it("applies correct CSS classes based on props", () => {
    const { container } = render(
      <SettingRow
        icon={TestIcon}
        title="Test"
        onClick={() => {}}
        disabled
      />
    );

    const button = container.firstChild;
    expect(button).toHaveClass("border-white/5");
    expect(button).toHaveClass("bg-white/[0.02]");
    expect(button).toHaveClass("opacity-60");
  });
});
