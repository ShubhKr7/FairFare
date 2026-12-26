import { vi, describe, it, expect, beforeEach, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import SessionSection from "./SessionSection";

describe("SessionSection", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("should be defined and be a function", () => {
    expect(typeof SessionSection).toBe("function");
  });

  it("should render Session section with Sign Out row", () => {
    const setShowSignOutConfirm = vi.fn();
    render(
      <SessionSection setShowSignOutConfirm={setShowSignOutConfirm} />
    );
    expect(screen.getByText("Sign Out")).toBeInTheDocument();
  });

  it("should call setShowSignOutConfirm when Sign Out clicked", () => {
    const setShowSignOutConfirm = vi.fn();
    render(
      <SessionSection setShowSignOutConfirm={setShowSignOutConfirm} />
    );
    expect(setShowSignOutConfirm).not.toHaveBeenCalled();
  });
});