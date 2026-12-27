import { useCallback } from "react";
import Cookies from "js-cookie";
import toast from "react-hot-toast";
import { guardOfflineAction } from "../../utils/offlineGuard";

const API_BASE = import.meta.env.VITE_API_BASE_URL;

/**
 * Voice-input controller for the PersonalExpense page.
 *
 * useVoice(api, recognitionRef, setIsListening, setIsProcessingVoice,
 *          setAmount, setText)
 *   - handleStopListening(): stops the active SpeechRecognition instance.
 *   - handleVoiceInput(): starts web-voice recognition; on result, pipes the
 *     transcript into processVoiceExpense.
 *   - processVoiceExpense(transcript): sends the transcript to the AI
 *     parse-expense endpoint and fills the form with the result.
 */

export const useVoice = (
  api,
  recognitionRef,
  setIsListening,
  setIsProcessingVoice,
  setAmount,
  setText
) => {
  const processVoiceExpense = useCallback(
    async (transcript) => {
      const toastId = toast.loading("Analyzing expense...");
      const safetyTimeout = setTimeout(() => {
        setIsProcessingVoice(false);
        toast.error("AI is taking too long. Please try again.", { id: toastId });
      }, 15000);

      try {
        const voiceUserId = Cookies.get("id");
        const { data } = await api.post(`${API_BASE}/ai/parse-expense`, {
          prompt: transcript,
          userId: voiceUserId,
          context: "personal",
        });

        if (data.amount) setAmount(parseFloat(data.amount));
        if (data.title) setText(data.title);
        toast.success("Expense details filled!", { id: toastId });
      } catch (err) {
        console.error(err);
        toast.error(err.response?.data?.error || "Failed to parse voice command.", {
          id: toastId,
        });
      } finally {
        clearTimeout(safetyTimeout);
        setIsProcessingVoice(false);
      }
    },
    [api, setIsProcessingVoice, setAmount, setText]
  );

  const handleStopListening = useCallback(() => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
  }, [recognitionRef]);

  const handleVoiceInput = useCallback(
    (event) => {
      // Voice add is a write path — blocked in offline mode
      if (!guardOfflineAction(event)) return;
      const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      toast.error("Voice recognition not supported in this browser.");
      return;
    }

    const recognition = new SpeechRecognition();
    recognitionRef.current = recognition;
    recognition.lang = "en-IN";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setIsListening(true);
      toast("Listening...", { icon: "🎤", id: "voice-toast" });
    };
    recognition.onend = () => setIsListening(false);
    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      toast.success(`Heard: "${transcript}"`, { id: "voice-toast" });
      setIsListening(false);
      setIsProcessingVoice(true);
      processVoiceExpense(transcript);
    };
    recognition.onerror = (event) => {
      setIsListening(false);
      console.error("Voice error:", event.error);
      if (event.error === "not-allowed") {
        toast.error("Mic access blocked. Check your browser permissions.", {
          id: "voice-toast",
          duration: 5000,
        });
      } else {
        toast.error("Error capturing voice. Try again.", {
          id: "voice-toast",
        });
      }
    };
    recognition.start();
  }, [recognitionRef, setIsListening, setIsProcessingVoice, processVoiceExpense]);

  return { handleStopListening, handleVoiceInput, processVoiceExpense };
};
