// @vitest-environment jsdom

import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook } from "@testing-library/react";
import { useInitEffects } from "../../../../src/controllers/edit-personal-transaction/init";

vi.mock("react-hot-toast", () => {
  const toast = {
    error: vi.fn(),
    success: vi.fn(),
    warning: vi.fn(),
    info: vi.fn(),
  };
  return { __esModule: true, default: toast, toast };
});

import { toast } from "react-hot-toast";

describe("useInitEffects controller", () => {
  const handleScrollTop = vi.fn();
  const navigate = vi.fn();
  const setForm = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("scrolls to top on mount", () => {
    renderHook(() =>
      useInitEffects(
        handleScrollTop,
        { _id: "exp_1", time: "2024-01-15T12:00:00Z", title: "Lunch", amount: 250 },
        navigate,
        setForm
      )
    );

    expect(handleScrollTop).toHaveBeenCalled();
  });

  it("populates the form from the router-provided expense (time + title)", () => {
    renderHook(() =>
      useInitEffects(
        handleScrollTop,
        { _id: "exp_1", time: "2024-01-15T17:30:00", title: "Lunch", amount: 250 },
        navigate,
        setForm
      )
    );

    expect(setForm).toHaveBeenCalledTimes(1);
    const form = setForm.mock.calls[0][0];
    expect(form.description).toBe("Lunch");
    expect(form.amount).toBe("250");
    expect(typeof form.date).toBe("string");
    expect(typeof form.time).toBe("string");
    expect(navigate).not.toHaveBeenCalled();
  });

  it("falls back to date and description fields when time and title are missing", () => {
    renderHook(() =>
      useInitEffects(
        handleScrollTop,
        { _id: "exp_2", date: "2024-02-20", description: "Dinner", amount: 120 },
        navigate,
        setForm
      )
    );

    const form = setForm.mock.calls[0][0];
    expect(form.description).toBe("Dinner");
    expect(form.amount).toBe("120");
  });

  it("falls back to createdAt and an empty description when nothing else exists", () => {
    renderHook(() =>
      useInitEffects(
        handleScrollTop,
        { _id: "exp_3", createdAt: "2024-03-01T08:00:00Z", amount: 75 },
        navigate,
        setForm
      )
    );

    const form = setForm.mock.calls[0][0];
    expect(form.description).toBe("");
    expect(form.amount).toBe("75");
  });

  it("toasts an error and navigates back when no expense is provided", () => {
    renderHook(() =>
      useInitEffects(handleScrollTop, null, navigate, setForm)
    );

    expect(toast.error).toHaveBeenCalledWith("No transaction data found");
    expect(navigate).toHaveBeenCalledWith(-1);
    expect(setForm).not.toHaveBeenCalled();
  });
});
