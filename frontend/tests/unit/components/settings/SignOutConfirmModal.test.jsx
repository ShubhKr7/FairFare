// =============================================================================
// frontend/tests/unit/components/settings/SignOutConfirmModal.test.jsx
// -----------------------------------------------------------------------------
// Unit tests for the SignOutConfirmModal component
// =============================================================================

// @vitest-environment jsdom

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import React from "react";
import { render, screen } from "@testing-library/react";
import SignOutConfirmModal from "../../../../src/components/settings/SignOutConfirmModal";

describe("SignOutConfirmModal component", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders Cancel button that closes the modal", () => {
    const mockSetShowSignOutConfirm = vi.fn();
    render(
      <SignOutConfirmModal
        showSignOutConfirm={true}
        setShowSignOutConfirm={mockSetShowSignOutConfirm}
        navigate={() => {}}
      />
    );

    expect(screen.getByRole("button", { name: /Cancel/i })).toBeInTheDocument();
  });

  it("clicking Cancel closes the modal (sets showSignOutConfirm to false)", () => {
    const mockSetShowSignOutConfirm = vi.fn();
    render(
      <SignOutConfirmModal
        showSignOutConfirm={true}
        setShowSignOutConfirm={mockSetShowSignOutConfirm}
        navigate={() => {}}
      />
    );

    screen.getByRole("button", { name: /Cancel/i }).click();
    expect(mockSetShowSignOutConfirm).toHaveBeenCalledWith(false);
  });

  it("renders Sign Out button", () => {
    const mockHandleSignOut = vi.fn();
    render(
      <SignOutConfirmModal
        showSignOutConfirm={true}
        setShowSignOutConfirm={() => {}}
        handleSignOut={mockHandleSignOut}
      />
    );

    expect(screen.getByRole("button", { name: /Sign Out/i })).toBeInTheDocument();
  });

  it("clicking Sign Out calls handleSignOut", () => {
    const mockHandleSignOut = vi.fn();
    const mockSetShowSignOutConfirm = vi.fn();
    render(
      <SignOutConfirmModal
        showSignOutConfirm={true}
        setShowSignOutConfirm={mockSetShowSignOutConfirm}
        handleSignOut={mockHandleSignOut}
      />
    );

    screen.getByRole("button", { name: /Sign Out/i }).click();
    expect(mockHandleSignOut).toHaveBeenCalled();
  });
});
