// =============================================================================
// frontend/tests/unit/components/settings/AccountSection.test.jsx
// -----------------------------------------------------------------------------
// Unit tests for the AccountSection component
// =============================================================================

// @vitest-environment jsdom

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import React from "react";
import { render, screen } from "@testing-library/react";
import AccountSection from "../../../../src/components/settings/AccountSection";

describe("AccountSection component", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders Profile navigation link", () => {
    const mockNavigate = vi.fn();
    render(<AccountSection navigate={mockNavigate} user={{ email: "test@example.com" }} />);

    expect(screen.getByText(/Profile/i)).toBeInTheDocument();
  });

  it("calls navigate('/profile') on Profile click", () => {
    const mockNavigate = vi.fn();
    render(<AccountSection navigate={mockNavigate} user={{ email: "test@example.com" }} />);

    screen.getByText(/Profile/i).click();
    expect(mockNavigate).toHaveBeenCalledWith("/profile");
  });

  it("renders Forgot Password link", () => {
    const mockNavigate = vi.fn();
    render(<AccountSection navigate={mockNavigate} user={{}} />);

    expect(screen.getByText(/Forgot Password/i)).toBeInTheDocument();
  });

  it("calls navigate('/change-password') on Forgot Password click", () => {
    const mockNavigate = vi.fn();
    render(<AccountSection navigate={mockNavigate} user={{}} />);

    screen.getByText(/Forgot Password/i).click();
    expect(mockNavigate).toHaveBeenCalledWith("/change-password");
  });
});
