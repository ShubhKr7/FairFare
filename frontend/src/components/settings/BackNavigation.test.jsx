import { vi, describe, it, expect, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import BackNavigation from "./BackNavigation";

describe("BackNavigation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("should be defined and be a function", () => {
    expect(typeof BackNavigation).toBe("function");
  });

  it("should render back navigation button", () => {
    const navigate = vi.fn();
    render(<BackNavigation navigate={navigate} />);
    const button = screen.getByRole("button", { name: "Go back" });
    fireEvent.click(button);
    expect(navigate).toHaveBeenCalledWith(-1);
  });
});