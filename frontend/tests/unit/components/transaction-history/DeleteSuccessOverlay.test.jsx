// =============================================================================
// frontend/tests/unit/components/transaction-history/DeleteSuccessOverlay.test.jsx
// Unit tests for the DeleteSuccessOverlay component
// =============================================================================

// @vitest-environment jsdom

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import React from "react";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { DeleteSuccessOverlay } from "../../../../src/components/transaction-history/DeleteSuccessOverlay";

describe("DeleteSuccessOverlay component", () => {
  const setDeleteSuccessOverlay = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it("renders nothing when deleteSuccessOverlay is falsy", () => {
    render(<DeleteSuccessOverlay deleteSuccessOverlay={null} setDeleteSuccessOverlay={setDeleteSuccessOverlay} />);
    expect(screen.queryByText("Transaction Deleted!")).toBeNull();
  });

  it("renders the success message when the overlay is active", () => {
    render(
      <DeleteSuccessOverlay
        deleteSuccessOverlay={{ _id: "tx1" }}
        setDeleteSuccessOverlay={setDeleteSuccessOverlay}
      />
    );
    expect(screen.getByText("Transaction Deleted!")).toBeInTheDocument();
    expect(screen.getByText("Successfully deleted and balance updated")).toBeInTheDocument();
    expect(screen.getByText("Tap anywhere to dismiss")).toBeInTheDocument();
  });

  it("dismisses the overlay when it is clicked", () => {
    render(
      <DeleteSuccessOverlay
        deleteSuccessOverlay={{ _id: "tx1" }}
        setDeleteSuccessOverlay={setDeleteSuccessOverlay}
      />
    );
    fireEvent.click(screen.getByText("Transaction Deleted!"));
    expect(setDeleteSuccessOverlay).toHaveBeenCalledWith(null);
  });
});
