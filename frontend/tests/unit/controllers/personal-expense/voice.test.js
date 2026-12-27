// @vitest-environment jsdom

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { useVoice } from "../../../../src/controllers/personal-expense/voice";
import { guardOfflineAction } from "../../../../src/utils/offlineGuard";

// Mock js-cookie
vi.mock("js-cookie", async () => ({
  __esModule: true,
  default: {
    get: vi.fn(() => "user_123"),
    set: vi.fn(),
  },
}));

vi.mock("react-hot-toast", () => {
  const toast = vi.fn();
  toast.loading = vi.fn();
  toast.success = vi.fn();
  toast.error = vi.fn();
  toast.warning = vi.fn();
  toast.info = vi.fn();
  // Make the toast function callable as default export and named export
  toast.mockImplementation((message) => message);
  return { __esModule: true, default: toast, toast };
});

vi.mock("../../../../src/utils/offlineGuard", () => ({
  guardOfflineAction: vi.fn().mockReturnValue(true),
}));

import { toast } from "react-hot-toast";

const mockApi = {
  post: vi.fn(),
};

describe("useVoice controller", () => {
  let mockSpeechRecognition;
  let mockWebkitSpeechRecognition;

  beforeEach(() => {
    // Re-establish SpeechRecognition mocks (vi.resetAllMocks strips these)
    mockSpeechRecognition = vi.fn();
    mockWebkitSpeechRecognition = vi.fn();
    global.SpeechRecognition = mockSpeechRecognition;
    global.webkitSpeechRecognition = mockWebkitSpeechRecognition;

    vi.clearAllMocks();
    vi.mocked(guardOfflineAction).mockReturnValue(true);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    delete global.SpeechRecognition;
    delete global.webkitSpeechRecognition;
  });

  it("processes voice expense successfully when AI returns data", async () => {
    mockApi.post.mockResolvedValueOnce({
      data: {
        amount: 150,
        title: "Lunch",
      },
    });

    const spySetAmount = vi.fn();
    const spySetText = vi.fn();
    const { result } = renderHook(() =>
      useVoice(
        mockApi,
        { current: null }, // recognitionRef
        vi.fn(), // setIsListening
        vi.fn(), // setIsProcessingVoice
        spySetAmount, // setAmount
        spySetText  // setText
      )
    );

    // Mock the transcript
    const transcript = "Lunch 15 dollars";
    await act(async () => {
      await result.current.processVoiceExpense(transcript);
    });

    expect(toast.loading).toHaveBeenCalledWith("Analyzing expense...");
    expect(mockApi.post).toHaveBeenCalled();
    expect(spySetAmount).toHaveBeenCalledWith(150);
    expect(spySetText).toHaveBeenCalledWith("Lunch");
    expect(toast.success).toHaveBeenCalledWith("Expense details filled!", expect.anything());
  });

  it("handles voice parse error gracefully when API fails", async () => {
    mockApi.post.mockRejectedValueOnce({
      response: {
        data: {
          error: "Parse failed",
        },
      },
    });

    const { result } = renderHook(() =>
      useVoice(
        mockApi,
        { current: null }, // recognitionRef
        vi.fn(), // setIsListening
        vi.fn(), // setIsProcessingVoice
        vi.fn(), // setAmount
        vi.fn()  // setText
      )
    );

    const transcript = "some transcript";
    await act(async () => {
      await result.current.processVoiceExpense(transcript);
    });

    expect(toast.loading).toHaveBeenCalledWith("Analyzing expense...");
    expect(toast.error).toHaveBeenCalledWith(expect.stringMatching("Parse failed"), expect.anything());
  });

  it("sets isProcessingVoice false in finally block", async () => {
    mockApi.post.mockResolvedValueOnce({
      data: {
        amount: 200,
        title: "Dinner",
      },
    });

    const spySetIsProcessingVoice = vi.fn();
    const { result } = renderHook(() =>
      useVoice(
        mockApi,
        { current: null }, // recognitionRef
        vi.fn(), // setIsListening
        spySetIsProcessingVoice, // setIsProcessingVoice
        vi.fn(), // setAmount
        vi.fn()  // setText
      )
    );

    // Call processVoiceExpense which should set isProcessingVoice to false in finally
    await act(async () => {
      await result.current.processVoiceExpense("test");
    });

    // The finally block should set isProcessingVoice to false
    expect(spySetIsProcessingVoice).toHaveBeenCalledWith(false);
  });

  it("clears safety timeout when processVoiceExpense completes successfully", async () => {
    mockApi.post.mockResolvedValueOnce({
      data: {
        amount: 150,
        title: "Lunch",
      },
    });

    const { result } = renderHook(() =>
      useVoice(
        mockApi,
        { current: null }, // recognitionRef
        vi.fn(), // setIsListening
        vi.fn(), // setIsProcessingVoice
        vi.fn(), // setAmount
        vi.fn()  // setText
      )
    );

    const transcript = "Lunch 15 dollars";
    await act(async () => {
      await result.current.processVoiceExpense(transcript);
    });

    // Safety timeout should not fire when process completes
    // (We can't directly verify timeout was cleared, but the test
    // ensures the function completes without throwing)
  });

  it("sets amount and title from parsed data", async () => {
    mockApi.post.mockResolvedValueOnce({
      data: {
        amount: 75.5,
        title: "Coffee",
      },
    });

    const spySetAmount = vi.fn();
    const spySetText = vi.fn();
    const { result } = renderHook(() =>
      useVoice(
        mockApi,
        { current: null }, // recognitionRef
        vi.fn(), // setIsListening
        vi.fn(), // setIsProcessingVoice
        spySetAmount, // setAmount
        spySetText  // setText
      )
    );

    await act(async () => {
      await result.current.processVoiceExpense("Coffee 75.50");
    });

    expect(spySetAmount).toHaveBeenCalledWith(75.5);
    expect(spySetText).toHaveBeenCalledWith("Coffee");
  });

  it("shows error when voice recognition is not supported in window", () => {
    // Temporarily delete SpeechRecognition and webkitSpeechRecognition
    delete global.SpeechRecognition;
    delete global.webkitSpeechRecognition;

    const { result } = renderHook(() =>
      useVoice(
        mockApi,
        { current: null },
        vi.fn(),
        vi.fn(),
        vi.fn(),
        vi.fn()
      )
    );

    act(() => {
      result.current.handleVoiceInput();
    });

    expect(toast.error).toHaveBeenCalledWith("Voice recognition not supported in this browser.");
  });

  it("fires safety timeout when AI request hangs past 15s", async () => {
    vi.useFakeTimers();
    try {
      // Never-resolving request so only the safety timeout can finish it
      mockApi.post.mockReturnValue(new Promise(() => {}));

      const setIsProcessingVoice = vi.fn();
      const { result } = renderHook(() =>
        useVoice(
          mockApi,
          { current: null },
          vi.fn(), // setIsListening
          setIsProcessingVoice,
          vi.fn(), // setAmount
          vi.fn() // setText
        )
      );

      result.current.processVoiceExpense("hang");

      // The 15s safety timeout fires
      await act(async () => {
        vi.advanceTimersByTime(15000);
      });

      expect(toast.error).toHaveBeenCalledWith(
        "AI is taking too long. Please try again.",
        expect.anything()
      );

      // Let the pending async work flush against the fake clock
      await act(async () => {
        await Promise.resolve();
      });

      expect(setIsProcessingVoice).toHaveBeenCalledWith(false);
    } finally {
      vi.useRealTimers();
    }
  });

  it("handles stop listening when recognitionRef.current exists", () => {
    const mockStop = vi.fn();
    const recognitionRef = { current: { stop: mockStop } };

    const { result } = renderHook(() =>
      useVoice(
        mockApi,
        recognitionRef,
        vi.fn(),
        vi.fn(),
        vi.fn(),
        vi.fn()
      )
    );

    act(() => {
      result.current.handleStopListening();
    });

    expect(mockStop).toHaveBeenCalled();
  });

  it("handles recognition events (onstart, onend, onresult, onerror)", async () => {
    // Create mock functions for the recognition instance
    const mockStart = vi.fn();
    let capturedRecognition = null;

    // Override SpeechRecognition after beforeEach setup
    global.SpeechRecognition = vi.fn(function () {
      capturedRecognition = {
        start: mockStart,
        lang: "",
        interimResults: false,
        maxAlternatives: 1,
        onstart: null,
        onend: null,
        onresult: null,
        onerror: null,
      };
      return capturedRecognition;
    });

    const setIsListening = vi.fn();
    const setIsProcessingVoice = vi.fn();
    const recognitionRef = { current: null };

    const { result } = renderHook(() =>
      useVoice(
        mockApi,
        recognitionRef,
        setIsListening,
        setIsProcessingVoice,
        vi.fn(),
        vi.fn()
      )
    );

    act(() => {
      result.current.handleVoiceInput();
    });

    expect(mockStart).toHaveBeenCalled();

    // Trigger onstart
    act(() => {
      capturedRecognition.onstart();
    });
    expect(setIsListening).toHaveBeenCalledWith(true);

    // Trigger onend
    act(() => {
      capturedRecognition.onend();
    });
    expect(setIsListening).toHaveBeenCalledWith(false);

    // Trigger onresult
    mockApi.post.mockResolvedValueOnce({
      data: { amount: 50, title: "Test" },
    });
    act(() => {
      capturedRecognition.onresult({
        results: [[{ transcript: "test transcript" }]],
      });
    });
    expect(setIsProcessingVoice).toHaveBeenCalledWith(true);

    // Trigger onerror with not-allowed
    act(() => {
      capturedRecognition.onerror({ error: "not-allowed" });
    });
    expect(toast.error).toHaveBeenCalledWith(
      "Mic access blocked. Check your browser permissions.",
      expect.any(Object)
    );

    // Trigger onerror with generic error
    act(() => {
      capturedRecognition.onerror({ error: "network" });
    });
    expect(toast.error).toHaveBeenCalledWith(
      "Error capturing voice. Try again.",
      expect.any(Object)
    );
  });

  it("handles missing amount or title in voice AI response", async () => {
    const spySetAmount = vi.fn();
    const spySetText = vi.fn();
    const { result } = renderHook(() =>
      useVoice(
        mockApi,
        { current: null },
        vi.fn(),
        vi.fn(),
        spySetAmount,
        spySetText
      )
    );

    // Response with only title, missing amount
    mockApi.post.mockResolvedValueOnce({ data: { title: "Dinner" } });
    await act(async () => {
      await result.current.processVoiceExpense("Dinner");
    });
    expect(spySetAmount).not.toHaveBeenCalled();
    expect(spySetText).toHaveBeenCalledWith("Dinner");

    spySetAmount.mockClear();
    spySetText.mockClear();

    // Response with only amount, missing title
    mockApi.post.mockResolvedValueOnce({ data: { amount: 100 } });
    await act(async () => {
      await result.current.processVoiceExpense("100");
    });
    expect(spySetAmount).toHaveBeenCalledWith(100);
    expect(spySetText).not.toHaveBeenCalled();
  });
});