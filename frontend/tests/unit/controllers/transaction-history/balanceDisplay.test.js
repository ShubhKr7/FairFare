// @vitest-environment jsdom

// =============================================================================
// frontend/tests/unit/controllers/transaction-history/balanceDisplay.test.js
// -----------------------------------------------------------------------------
// Unit tests for the balance display formatter controller hook
// =============================================================================

import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook } from "@testing-library/react";
import { useGetBalanceDisplay } from "../../../../src/controllers/transaction-history/balanceDisplay";

describe("useGetBalanceDisplay", () => {
  const createHook = (friendName) => {
    return renderHook(() =>
      useGetBalanceDisplay(friendName)
    );
  };

  it("returns getBalanceDisplay function", () => {
    const friendName = { username: "Alice" };
    const { result } = createHook(friendName);
    expect(typeof result.current.getBalanceDisplay).toBe("function");
  });

  it("formats zero balance as settled", () => {
    const friendName = { username: "Alice" };
    const { result } = createHook(friendName);

    const display = result.current.getBalanceDisplay(0);
    expect(display.formatted).toBe("₹0.00");
    expect(display.label).toBe("All settled up");
    expect(display.colorClass).toBe("text-emerald-400");
  });

  it("formats positive balance", () => {
    const friendName = { username: "Alice" };
    const { result } = createHook(friendName);

    const display = result.current.getBalanceDisplay(50);
    expect(display.formatted).toBe("+₹50.00");
    expect(display.label).toBe("Alice owes you");
    expect(display.colorClass).toBe("text-emerald-400");
  });

  it("formats negative balance", () => {
    const friendName = { username: "Alice" };
    const { result } = createHook(friendName);

    const display = result.current.getBalanceDisplay(-30);
    expect(display.formatted).toBe("-₹30.00");
    expect(display.label).toBe("You owe Alice");
    expect(display.colorClass).toBe("text-rose-400");
  });

  it("handles very small balance as settled", () => {
    const friendName = { username: "Alice" };
    const { result } = createHook(friendName);

    const display = result.current.getBalanceDisplay(0.001);
    expect(display.formatted).toBe("₹0.00");
    expect(display.label).toBe("All settled up");
  });

  it("uses default 'Friend' when username is missing", () => {
    const friendName = {};
    const { result } = createHook(friendName);

    const display = result.current.getBalanceDisplay(50);
    expect(display.label).toBe("Friend owes you");
  });

  it("uses default 'Friend' when username is null", () => {
    const friendName = { username: null };
    const { result } = createHook(friendName);

    const display = result.current.getBalanceDisplay(50);
    expect(display.label).toBe("Friend owes you");
  });

  it("handles string username", () => {
    const friendName = { username: "Bob" };
    const { result } = createHook(friendName);

    // Test with positive balance
    const posDisplay = result.current.getBalanceDisplay(100);
    expect(posDisplay.formatted).toBe("+₹100.00");
    expect(posDisplay.label).toBe("Bob owes you");
    expect(posDisplay.colorClass).toBe("text-emerald-400");

    // Test with negative balance
    const negDisplay = result.current.getBalanceDisplay(-100);
    expect(negDisplay.formatted).toBe("-₹100.00");
    expect(negDisplay.label).toBe("You owe Bob");
    expect(negDisplay.colorClass).toBe("text-rose-400");
  });

  it("handles undefined friendName", () => {
    const friendName = undefined;
    const { result } = createHook(friendName);

    const display = result.current.getBalanceDisplay(50);
    expect(display.label).toBe("Friend owes you");
  });

  it("handles negative balance with undefined friendName", () => {
    const friendName = undefined;
    const { result } = createHook(friendName);

    const display = result.current.getBalanceDisplay(-50);
    expect(display.label).toBe("You owe Friend");
    expect(display.colorClass).toBe("text-rose-400");
  });
});