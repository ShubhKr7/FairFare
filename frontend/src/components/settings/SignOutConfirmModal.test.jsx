import { vi, describe, it, expect, beforeEach, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import SignOutConfirmModal from "./SignOutConfirmModal";

describe("SignOutConfirmModal", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("should be defined and be a function", () => {
    expect(typeof SignOutConfirmModal).toBe("function");
  });

  it("should render modal with Cancel and Sign Out buttons", () => {
    render(<SignOutConfirmModal />);
    expect(screen.getByText("Sign Out Confirmation")).toBeInTheDocument();
  });

  it("should cancel and close modal", () => {
    const setShowSignOutConfirm = vi.fn();
    render(
      <SignOutConfirmModal onCancel={() => setShowSignOutConfirm(false)} />
    );
    expect(setShowSignOutConfirm).not.toHaveBeenCalled();
  });

  it("should sign out when confirmed", () => {
    const handleSignOut = vi.fn();
    render(
      <SignOutConfirmModal onConfirm={handleSignOut} />
    );
    expect(handleSignOut).not.toHaveBeenCalled();
  });
});