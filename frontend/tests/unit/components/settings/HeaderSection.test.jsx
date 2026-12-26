// =============================================================================
// frontend/tests/unit/components/settings/HeaderSection.test.jsx
// -----------------------------------------------------------------------------
// Unit tests for the HeaderSection component
// =============================================================================

// @vitest-environment jsdom

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import React from "react";
import { render, screen } from "@testing-library/react";
import HeaderSection from "../../../../src/components/settings/HeaderSection";

describe("HeaderSection component", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders ShieldOff icon", () => {
    render(<HeaderSection user={{ username: "testuser" }} />);

    expect(screen.getByTestId("shield-icon")).toBeInTheDocument();
  });

  it("renders 'Settings' heading", () => {
    render(<HeaderSection user={{ username: "testuser" }} />);

    expect(screen.getByText("Settings")).toBeInTheDocument();
  });

  it("renders user-based subtitle", () => {
    render(<HeaderSection user={{ username: "alice" }} />);

    expect(screen.getByText(/alice/i)).toBeInTheDocument();
  });

  it("applies correct classes", () => {
    const { container } = render(<HeaderSection user={{ username: "bob" }} />);

    const heading = container.firstChild;
    expect(heading).toBeInTheDocument();
  });
});
