// =============================================================================
// frontend/tests/unit/components/edit-personal-transaction/ErrorOverlay.test.jsx
// Unit tests for the ErrorOverlay component
// =============================================================================

// @vitest-environment jsdom

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import React from "react";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";

import { ErrorOverlay } from "../../../../src/components/edit-personal-transaction/ErrorOverlay";

describe("ErrorOverlay component (edit-personal-transaction)", () => {
  const setErrorOverlay = vi.fn();

  beforeEach(() => vi.clearAllMocks());
  afterEach(() => cleanup());

  it("renders nothing when errorOverlay is null", () => {
    render(<ErrorOverlay errorOverlay={null} setErrorOverlay={setErrorOverlay} />);
    expect(screen.queryByText("Transmission Failed")).toBeNull();
    expect(screen.queryByText("Resume Protocol")).toBeNull();
  });

  it("renders the error overlay with the message", () => {
    render(
      <ErrorOverlay
        errorOverlay="Insufficient balance"
        setErrorOverlay={setErrorOverlay}
      />
    );
    expect(screen.getByText("Transmission Failed")).toBeInTheDocument();
    expect(screen.getByText('"Insufficient balance"')).toBeInTheDocument();
    expect(screen.getByText("Resume Protocol")).toBeInTheDocument();
  });

  it("calls setErrorOverlay(null) when the Resume Protocol button is clicked", () => {
    render(
      <ErrorOverlay
        errorOverlay="Failed to update record"
        setErrorOverlay={setErrorOverlay}
      />
    );
    fireEvent.click(screen.getByText("Resume Protocol"));
    expect(setErrorOverlay).toHaveBeenCalledWith(null);
  });
});
