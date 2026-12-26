import { vi, describe, it, expect, beforeEach, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import SecuritySection from "./SecuritySection";

describe("SecuritySection", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("should be defined and be a function", () => {
    expect(typeof SecuritySection).toBe("function");
  });

  it("should render Security section", () => {
    render(
      <SecuritySection
        lockEnabled={false}
        lockBusy={false}
        lockTimeoutSec={60}
        showTimeoutSelect={false}
        setShowTimeoutSelect={() => {}}
        showPinSetup={false}
        setShowPinSetup={() => {}}
        pinInput=""
        setPinInput={() => {}}
        handleToggleAppLock={() => {}}
        handleLockTimeoutChange={() => {}}
        handlePinSetup={() => {}}
      />
    );
    expect(screen.getByText("Security")).toBeInTheDocument();
  });
});