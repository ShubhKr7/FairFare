// =============================================================================
// frontend/tests/unit/components/quick-add-expense-modal/ModeSwitcher.test.jsx
// Unit tests for the QuickAddExpenseModal ModeSwitcher component
// =============================================================================

// @vitest-environment jsdom

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";

import {
  ModeSwitcher,
} from "../../../../src/components/quick-add-expense-modal/ModeSwitcher";

describe("ModeSwitcher component (quick-add-expense-modal)", () => {
  beforeEach(() => vi.clearAllMocks());
  afterEach(() => {
    vi.restoreAllMocks();
    cleanup();
  });

  it("renders split with friends button when mode is personal", () => {
    render(
      <ModeSwitcher mode="personal" setMode={vi.fn()} />
    );
    const splitButton = screen.getByRole("button", { name: /Split with Friends/ });
    expect(splitButton).toBeInTheDocument();
  });

  it("renders personal button when mode is not personal", () => {
    render(
      <ModeSwitcher mode="friends" setMode={vi.fn()} />
    );
    const personalButton = screen.getByRole("button", { name: /Personal\?/ });
    expect(personalButton).toBeInTheDocument();
  });

  it("renders add to group button always", () => {
    render(
      <ModeSwitcher mode="personal" setMode={vi.fn()} />
    );
    const groupButton = screen.getByRole("button", { name: /Add to Group\?/ });
    expect(groupButton).toBeInTheDocument();
  });

  it("switches to friends mode when split with friends clicked", () => {
    const handleSetMode = vi.fn();
    render(
      <ModeSwitcher mode="personal" setMode={handleSetMode} />
    );
    fireEvent.click(screen.getByRole("button", { name: /Split with Friends/ }));
    expect(handleSetMode).toHaveBeenCalledWith("friends");
  });

  it("switches to personal mode when personal button clicked", () => {
    const handleSetMode = vi.fn();
    render(
      <ModeSwitcher mode="friends" setMode={handleSetMode} />
    );
    fireEvent.click(screen.getByRole("button", { name: /Personal\?/ }));
    expect(handleSetMode).toHaveBeenCalledWith("personal");
  });

  it("switches to group mode when add to group clicked", () => {
    const handleSetMode = vi.fn();
    render(
      <ModeSwitcher mode="friends" setMode={handleSetMode} />
    );
    fireEvent.click(screen.getByRole("button", { name: /Add to Group\?/ }));
    expect(handleSetMode).toHaveBeenCalledWith("group");
  });
});
