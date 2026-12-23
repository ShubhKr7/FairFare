// =============================================================================
// frontend/tests/unit/components/personal-expense/DeleteOverlay.test.jsx
// Unit tests for the personal-expense DeleteOverlay component
// =============================================================================

// @vitest-environment jsdom

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";

import {
  DeleteOverlay,
} from "../../../../src/components/personal-expense/DeleteOverlay";

describe("DeleteOverlay component (personal-expense)", () => {
  beforeEach(() => vi.clearAllMocks());
  afterEach(() => cleanup());

  it("renders nothing when deleteOverlay is null", () => {
    const { container } = render(
      <DeleteOverlay deleteOverlay={null} setDeleteOverlay={vi.fn()} />
    );
    expect(container.textContent).toBe("");
  });

  it("shows the success branch when status is success", () => {
    render(
      <DeleteOverlay
        deleteOverlay={{ status: "success" }}
        setDeleteOverlay={vi.fn()}
      />
    );
    expect(screen.getByText("Entry Purged 💀")).toBeInTheDocument();
    expect(screen.getByText("Ledger data erased")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Dismiss" })).toBeNull();
  });

  it("shows the error branch with the provided message", () => {
    render(
      <DeleteOverlay
        deleteOverlay={{ status: "error", message: "Network error" }}
        setDeleteOverlay={vi.fn()}
      />
    );
    expect(screen.getByText("Network error")).toBeInTheDocument();
    expect(screen.getByText("Transmission aborted")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Dismiss" })).toBeInTheDocument();
  });

  it("falls back to the generic message when none is provided", () => {
    render(
      <DeleteOverlay
        deleteOverlay={{ status: "error" }}
        setDeleteOverlay={vi.fn()}
      />
    );
    expect(screen.getByText("Action Failed")).toBeInTheDocument();
  });

  it("dismisses via the Dismiss button on the error branch", () => {
    const setDeleteOverlay = vi.fn();
    render(
      <DeleteOverlay
        deleteOverlay={{ status: "error", message: "Boom" }}
        setDeleteOverlay={setDeleteOverlay}
      />
    );
    fireEvent.click(screen.getByRole("button", { name: "Dismiss" }));
    expect(setDeleteOverlay).toHaveBeenCalledWith(null);
  });

  it("dismisses when the backdrop is clicked", () => {
    const setDeleteOverlay = vi.fn();
    const { container } = render(
      <DeleteOverlay
        deleteOverlay={{ status: "success" }}
        setDeleteOverlay={setDeleteOverlay}
      />
    );
    fireEvent.click(container.firstChild);
    expect(setDeleteOverlay).toHaveBeenCalledWith(null);
  });
});
