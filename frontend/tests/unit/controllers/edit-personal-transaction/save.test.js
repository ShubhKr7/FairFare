// @vitest-environment jsdom

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { useSave } from "../../../../src/controllers/edit-personal-transaction/save";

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

describe("useSave controller", () => {
  const mockApi = { put: vi.fn() };
  const originalExpense = { _id: "exp_1" };

  const renderSaveHook = (form = { description: "Lunch", amount: "250", date: "2024-01-15", time: "17:30" }) => {
    const navigate = vi.fn();
    const setIsLoading = vi.fn();
    const setSuccessOverlay = vi.fn();
    const setErrorOverlay = vi.fn();

    const { result } = renderHook(() =>
      useSave(
        mockApi,
        originalExpense,
        form,
        navigate,
        setIsLoading,
        setSuccessOverlay,
        setErrorOverlay
      )
    );

    return { result, navigate, setIsLoading, setSuccessOverlay, setErrorOverlay };
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns a handleSave function", () => {
    const { result } = renderSaveHook();
    expect(typeof result.current.handleSave).toBe("function");
  });

  it("rejects an empty description", async () => {
    const { result } = renderSaveHook({ description: "   ", amount: "250" });
    await act(async () => {
      await result.current.handleSave();
    });
    expect(toast.error).toHaveBeenCalledWith("Please fill description and a valid amount");
    expect(mockApi.put).not.toHaveBeenCalled();
  });

  it("rejects an empty amount", async () => {
    const { result } = renderSaveHook({ description: "Lunch", amount: "" });
    await act(async () => {
      await result.current.handleSave();
    });
    expect(toast.error).toHaveBeenCalledWith("Please fill description and a valid amount");
    expect(mockApi.put).not.toHaveBeenCalled();
  });

  it("rejects a non-positive amount", async () => {
    const { result } = renderSaveHook({ description: "Lunch", amount: "0" });
    await act(async () => {
      await result.current.handleSave();
    });
    expect(toast.error).toHaveBeenCalledWith("Please fill description and a valid amount");
    expect(mockApi.put).not.toHaveBeenCalled();
  });

  it("saves successfully and navigates back after the overlay", async () => {
    mockApi.put.mockResolvedValueOnce({ data: { _id: "exp_1" } });
    vi.useFakeTimers();
    try {
      const { result, navigate, setIsLoading, setSuccessOverlay, setErrorOverlay } =
        renderSaveHook();

      await act(async () => {
        result.current.handleSave();
      });

      expect(mockApi.put).toHaveBeenCalledWith(
        "/expenses/personal/exp_1",
        expect.objectContaining({
          description: "Lunch",
          amount: 250,
          date: expect.any(Date),
        })
      );
      expect(setSuccessOverlay).toHaveBeenLastCalledWith(true);
      expect(setErrorOverlay).not.toHaveBeenCalled();

      await act(async () => {
        vi.advanceTimersByTime(2500);
      });

      expect(setSuccessOverlay).toHaveBeenLastCalledWith(false);
      expect(navigate).toHaveBeenCalledWith(-1);
      expect(setIsLoading).toHaveBeenLastCalledWith(false);
    } finally {
      vi.useRealTimers();
    }
  });

  it("shows a generic error overlay when the API fails without a response", async () => {
    mockApi.put.mockRejectedValueOnce(new Error("Network down"));
    const { result, setErrorOverlay } = renderSaveHook();

    await act(async () => {
      await result.current.handleSave();
    });

    expect(setErrorOverlay).toHaveBeenCalledWith("Failed to update record");
  });

  it("surfaces the server-provided message when the API returns one", async () => {
    mockApi.put.mockRejectedValueOnce({
      response: { data: { message: "Insufficient balance" } },
    });
    const { result, setErrorOverlay } = renderSaveHook();

    await act(async () => {
      await result.current.handleSave();
    });

    expect(setErrorOverlay).toHaveBeenCalledWith("Insufficient balance");
  });
});
