import { vi, describe, it, expect, beforeEach, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import SettingsCard from "./SettingsCard";

describe("SettingsCard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("should be defined and be a function", () => {
    expect(typeof SettingsCard).toBe("function");
  });

  it("should render card wrapper", () => {
    render(
      <SettingsCard>
        <div>Test Content</div>
      </SettingsCard>
    );
    expect(screen.getByText("Test Content")).toBeInTheDocument();
  });
});