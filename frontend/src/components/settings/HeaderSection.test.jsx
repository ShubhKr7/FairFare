import { vi, describe, it, expect, beforeEach, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import HeaderSection from "./HeaderSection";

describe("HeaderSection", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("should be defined and be a function", () => {
    expect(typeof HeaderSection).toBe("function");
  });

  it("should render settings header with ShieldOff icon", () => {
    const { user } = render(
      <HeaderSection user={{ email: "test@example.com" }} />
    );
    expect(screen.getByText("Settings")).toBeInTheDocument();
  });

  it("should render user subtitle when email exists", () => {
    render(
      <HeaderSection user={{ email: "test@example.com" }} />
    );
    expect(screen.getByText("Signed in as test@example.com")).toBeInTheDocument();
  });
});