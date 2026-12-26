import { vi, describe, it, expect, beforeEach, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import PinSetup from "./PinSetup";

describe("PinSetup", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("should be defined and be a function", () => {
    expect(typeof PinSetup).toBe("function");
  });

  it("should render PIN setup section", () => {
    render(
      <PinSetup
        lockEnabled={false}
        showPinSetup={false}
        setShowPinSetup={() => {}}
        pinInput=""
        setPinInput={() => {}}
        lockBusy={false}
        handlePinSetup={() => {}}
      />
    );
    expect(screen.getByText("PIN")).toBeInTheDocument();
  });
});