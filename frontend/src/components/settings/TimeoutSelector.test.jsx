import { vi, describe, it, expect, beforeEach, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import TimeoutSelector from "./TimeoutSelector";

describe("TimeoutSelector", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("should be defined and be a function", () => {
    expect(typeof TimeoutSelector).toBe("function");
  });

  it("should render Lock Timeout section", () => {
    render(
      <TimeoutSelector
        lockTimeoutSec={60}
        showTimeoutSelect={false}
        setShowTimeoutSelect={() => {}}
        handleLockTimeoutChange={() => {}}
      />
    );
    expect(screen.getByText("Lock Timeout")).toBeInTheDocument();
  });
});