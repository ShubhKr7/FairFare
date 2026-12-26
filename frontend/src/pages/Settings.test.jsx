import { vi, describe, it, expect, beforeEach, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import Settings from "./Settings";

describe("Settings page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Mock Cookies
    Object.defineProperty(global, "js_cookie", {
      value: {
        get: vi.fn(() => undefined),
      },
      writable: true,
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("should be defined and be a function", () => {
    expect(typeof Settings).toBe("function");
  });

  it("renders the Settings page structure", () => {
    render(<Settings />);
    expect(screen.getByText("Settings")).toBeInTheDocument();
  });

  it("renders BackgroundEffects", () => {
    render(<Settings />);
    const bgElements = screen.getAllByRole("img");
    expect(bgElements.length > 0).toBe(true);
  });
});