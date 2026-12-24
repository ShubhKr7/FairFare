// @vitest-environment jsdom

// =============================================================================
// frontend/tests/unit/controllers/quick-add-expense-modal/voice.test.js
// Unit tests for the quick-add-expense-modal voice controller
// =============================================================================

import { describe, it, expect, vi, afterEach, beforeEach } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { useVoice } from "../../../../src/controllers/quick-add-expense-modal/voice";
import { toast } from "react-hot-toast";

vi.mock("js-cookie", () => ({
  default: {
    get: vi.fn((key) => (key === "id" ? "user_123" : undefined)),
    set: vi.fn(),
    remove: vi.fn(),
  },
}));

vi.mock("react-hot-toast", () => {
  const mockToastFn = Object.assign(vi.fn(), {
    error: vi.fn(),
    success: vi.fn(),
    loading: vi.fn(),
    dismiss: vi.fn(),
    info: vi.fn(),
  });
  return {
    default: mockToastFn,
    toast: mockToastFn,
  };
});

let capturedRecognition = null;

const createMockSpeechRecognition = () => {
  return class MockSpeechRecognition extends EventTarget {
    constructor() {
      super();
      this.onresult = null;
      this.onerror = null;
      this.onend = null;
      this.onstart = null;
      this.lang = "";
      this.interimResults = false;
      this.maxAlternatives = 1;
      this.isListening = false;
    }
    start() {
      capturedRecognition = this;
      this.isListening = true;
      if (this.onstart) {
        this.onstart(new Event("start"));
      }
      this.dispatchEvent(new Event("start"));
    }
    stop() {
      this.isListening = false;
      if (this.onend) {
        this.onend(new Event("end"));
      }
      this.dispatchEvent(new Event("end"));
    }
  };
};

const originalSpeechRecognition = globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition;

describe("useVoice controller", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    capturedRecognition = null;
    globalThis.SpeechRecognition = createMockSpeechRecognition();
    globalThis.webkitSpeechRecognition = createMockSpeechRecognition();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    if (originalSpeechRecognition) {
      globalThis.SpeechRecognition = originalSpeechRecognition;
      globalThis.webkitSpeechRecognition = originalSpeechRecognition;
    }
  });

  it("starts listening and sets isListening true via callback", () => {
    const setIsListening = vi.fn();
    const recognitionRef = { current: null };

    const { result } = renderHook(() =>
      useVoice({
        recognitionRef,
        isListening: false,
        setIsListening,
        setMagicPrompt: vi.fn(),
        handleMagicAdd: vi.fn(),
      })
    );

    act(() => {
      result.current.startListening();
    });

    expect(setIsListening).toHaveBeenCalledWith(true);
    expect(capturedRecognition).not.toBeNull();
    expect(capturedRecognition.isListening).toBe(true);
  });

  it("calls toast with listening message when starting", () => {
    const setIsListening = vi.fn();
    const recognitionRef = { current: null };

    const { result } = renderHook(() =>
      useVoice({
        recognitionRef,
        isListening: false,
        setIsListening,
        setMagicPrompt: vi.fn(),
        handleMagicAdd: vi.fn(),
      })
    );

    act(() => {
      result.current.startListening();
    });

    expect(toast).toHaveBeenCalledWith("Listening...", { icon: "🎤", id: "voice-toast" });
  });

  it("stops listening when already listening", () => {
    const setIsListening = vi.fn();
    const recognitionRef = { current: null };

    const { result } = renderHook(() =>
      useVoice({
        recognitionRef,
        isListening: true,
        setIsListening,
        setMagicPrompt: vi.fn(),
        handleMagicAdd: vi.fn(),
      })
    );

    // Capture a recognition instance first
    act(() => {
      result.current.startListening();
    });

    // Now set recognition to an already-listening instance
    act(() => {
      recognitionRef.current = capturedRecognition;
      result.current.startListening();
    });

    // When already listening, it should call stop() and not setIsListening(true)
    // The stop() is called, which triggers onend -> setIsListening(false)
  });

  it("handles onend event via dispatchEvent", async () => {
    const setIsListening = vi.fn();
    const recognitionRef = { current: null };

    const { result } = renderHook(() =>
      useVoice({
        recognitionRef,
        isListening: false,
        setIsListening,
        setMagicPrompt: vi.fn(),
        handleMagicAdd: vi.fn(),
      })
    );

    act(() => {
      result.current.startListening();
    });

    // Simulate onend event
    await act(async () => {
      if (capturedRecognition.onend) {
        capturedRecognition.onend(new Event("end"));
      }
    });

    expect(setIsListening).toHaveBeenCalledWith(false);
  });

  it("handles onresult event and calls handleMagicAdd", async () => {
    const setMagicPrompt = vi.fn();
    const handleMagicAdd = vi.fn();
    const setIsListening = vi.fn();
    const recognitionRef = { current: null };

    const { result } = renderHook(() =>
      useVoice({
        recognitionRef,
        isListening: false,
        setIsListening,
        setMagicPrompt,
        handleMagicAdd,
      })
    );

    act(() => {
      result.current.startListening();
    });

    // Simulate onresult with transcript
    const mockEvent = {
      results: {
        0: { 0: { transcript: "Test transcript" } },
        length: 1,
      },
    };

    await act(async () => {
      if (capturedRecognition.onresult) {
        capturedRecognition.onresult(mockEvent);
      }
    });

    expect(setMagicPrompt).toHaveBeenCalledWith("Test transcript");
    expect(handleMagicAdd).toHaveBeenCalledWith("Test transcript");
    expect(setIsListening).toHaveBeenCalledWith(false);
  });

  it("handles onresult event with multiple words", async () => {
    const setMagicPrompt = vi.fn();
    const handleMagicAdd = vi.fn();
    const setIsListening = vi.fn();
    const recognitionRef = { current: null };

    const { result } = renderHook(() =>
      useVoice({
        recognitionRef,
        isListening: false,
        setIsListening,
        setMagicPrompt,
        handleMagicAdd,
      })
    );

    act(() => {
      result.current.startListening();
    });

    const mockEvent = {
      results: {
        0: { 0: { transcript: "Lunch Pizza with Alice 500 rupees" } },
        length: 1,
      },
    };

    await act(async () => {
      if (capturedRecognition.onresult) {
        capturedRecognition.onresult(mockEvent);
      }
    });

    expect(setMagicPrompt).toHaveBeenCalledWith("Lunch Pizza with Alice 500 rupees");
    expect(handleMagicAdd).toHaveBeenCalledWith("Lunch Pizza with Alice 500 rupees");
  });

  it("handles onerror with not-allowed error", async () => {
    const setIsListening = vi.fn();
    const recognitionRef = { current: null };

    const { result } = renderHook(() =>
      useVoice({
        recognitionRef,
        isListening: false,
        setIsListening,
        setMagicPrompt: vi.fn(),
        handleMagicAdd: vi.fn(),
      })
    );

    act(() => {
      result.current.startListening();
    });

    await act(async () => {
      if (capturedRecognition.onerror) {
        capturedRecognition.onerror({ error: "not-allowed" });
      }
    });

    expect(setIsListening).toHaveBeenCalledWith(false);
    expect(toast.error).toHaveBeenCalledWith(
      "Microphone access blocked. Please enable it in browser settings.",
      { duration: 5000 }
    );
  });

  it("handles onerror with generic error", async () => {
    const setIsListening = vi.fn();
    const recognitionRef = { current: null };

    const { result } = renderHook(() =>
      useVoice({
        recognitionRef,
        isListening: false,
        setIsListening,
        setMagicPrompt: vi.fn(),
        handleMagicAdd: vi.fn(),
      })
    );

    act(() => {
      result.current.startListening();
    });

    await act(async () => {
      if (capturedRecognition.onerror) {
        capturedRecognition.onerror({ error: "network" });
      }
    });

    expect(setIsListening).toHaveBeenCalledWith(false);
    expect(toast.error).toHaveBeenCalledWith("Could not understand. Try again!");
  });

  it("handles onerror with no-speech error (no toast shown)", async () => {
    const setIsListening = vi.fn();
    const recognitionRef = { current: null };

    const { result } = renderHook(() =>
      useVoice({
        recognitionRef,
        isListening: false,
        setIsListening,
        setMagicPrompt: vi.fn(),
        handleMagicAdd: vi.fn(),
      })
    );

    act(() => {
      result.current.startListening();
    });

    await act(async () => {
      if (capturedRecognition.onerror) {
        capturedRecognition.onerror({ error: "no-speech" });
      }
    });

    expect(setIsListening).toHaveBeenCalledWith(false);
    // Should NOT call toast.error for no-speech
    expect(toast.error).not.toHaveBeenCalled();
  });

  it("sets recognition lang to en-IN", () => {
    const setIsListening = vi.fn();
    const recognitionRef = { current: null };

    const { result } = renderHook(() =>
      useVoice({
        recognitionRef,
        isListening: false,
        setIsListening,
        setMagicPrompt: vi.fn(),
        handleMagicAdd: vi.fn(),
      })
    );

    act(() => {
      result.current.startListening();
    });

    expect(capturedRecognition.lang).toBe("en-IN");
  });

  it("sets recognition interimResults to false", () => {
    const setIsListening = vi.fn();
    const recognitionRef = { current: null };

    const { result } = renderHook(() =>
      useVoice({
        recognitionRef,
        isListening: false,
        setIsListening,
        setMagicPrompt: vi.fn(),
        handleMagicAdd: vi.fn(),
      })
    );

    act(() => {
      result.current.startListening();
    });

    expect(capturedRecognition.interimResults).toBe(false);
  });

  it("sets recognition maxAlternatives to 1", () => {
    const setIsListening = vi.fn();
    const recognitionRef = { current: null };

    const { result } = renderHook(() =>
      useVoice({
        recognitionRef,
        isListening: false,
        setIsListening,
        setMagicPrompt: vi.fn(),
        handleMagicAdd: vi.fn(),
      })
    );

    act(() => {
      result.current.startListening();
    });

    expect(capturedRecognition.maxAlternatives).toBe(1);
  });

  it("stores recognition instance in ref", () => {
    const setIsListening = vi.fn();
    const recognitionRef = { current: null };

    const { result } = renderHook(() =>
      useVoice({
        recognitionRef,
        isListening: false,
        setIsListening,
        setMagicPrompt: vi.fn(),
        handleMagicAdd: vi.fn(),
      })
    );

    act(() => {
      result.current.startListening();
    });

    expect(recognitionRef.current).toBe(capturedRecognition);
  });

  it("shows a not-supported error toast when SpeechRecognition is unavailable", () => {
    delete globalThis.SpeechRecognition;
    delete globalThis.webkitSpeechRecognition;

    const setIsListening = vi.fn();
    const recognitionRef = { current: null };

    const { result } = renderHook(() =>
      useVoice({
        recognitionRef,
        isListening: false,
        setIsListening,
        setMagicPrompt: vi.fn(),
        handleMagicAdd: vi.fn(),
      })
    );

    act(() => {
      result.current.startListening();
    });

    expect(toast.error).toHaveBeenCalledWith("Voice input is not supported in your browser.");
    expect(setIsListening).not.toHaveBeenCalled();
  });

  it("returns isListening from the hook", () => {
    const setIsListening = vi.fn();
    const recognitionRef = { current: null };

    const { result } = renderHook(() =>
      useVoice({
        recognitionRef,
        isListening: false,
        setIsListening,
        setMagicPrompt: vi.fn(),
        handleMagicAdd: vi.fn(),
      })
    );

    expect(result.current.isListening).toBe(false);
  });
});