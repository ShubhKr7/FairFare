import { vi, describe, it, expect, beforeEach, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import AccountSection from "./AccountSection";

describe("AccountSection", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("should be defined and be a function", () => {
    expect(typeof AccountSection).toBe("function");
  });

  it("should render Account section with Profile and Forgot Password rows", () => {
    const navigate = vi.fn();
    render(
      <AccountSection user={{ email: "test@example.com" }} navigate={navigate} />
    );
    expect(screen.getByText("Profile")).toBeInTheDocument();
    expect(screen.getByText("Forgot Password")).toBeInTheDocument();
  });

  it("should render Forgot Password row", () => {
    const navigate = vi.fn();
    render(
      <AccountSection user={{ email: "test@example.com" }} navigate={navigate} />
    );
    expect(navigate).toHaveBeenCalledWith("/change-password");
  });
});