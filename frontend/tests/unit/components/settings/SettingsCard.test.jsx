// =============================================================================
// frontend/tests/unit/components/settings/SettingsCard.test.jsx
// -----------------------------------------------------------------------------
// Unit tests for the SettingsCard component
// =============================================================================

// @vitest-environment jsdom

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import React from "react";
import { render, screen } from "@testing-library/react";
import SettingsCard from "../../../../src/components/settings/SettingsCard";

describe("SettingsCard component", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders children inside the card body", () => {
    const testContent = <div>Test content</div>;
    render(<SettingsCard>{testContent}</SettingsCard>);

    expect(screen.getByText("Test content")).toBeInTheDocument();
  });

  it("applies card wrapper classes", () => {
    const { container } = render(<SettingsCard>Test</SettingsCard>);

    const card = container.firstChild;
    expect(card).toBeInTheDocument();
    // Check for the padded body structure
    expect(container.innerHTML).toContain("rounded-[2.5rem]");
    expect(container.innerHTML).toContain("border");
  });
});
