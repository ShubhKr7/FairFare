import toast from "react-hot-toast";

/**
 * Web Speech API voice input: transcribes the prompt into magicPrompt and
 * immediately pipes the transcript into the AI magic flow.
 */
export const useVoice = ({
  recognitionRef,
  isListening,
  setIsListening,
  setMagicPrompt,
  handleMagicAdd,
}) => {
  const startListening = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      toast.error("Voice input is not supported in your browser.");
      return;
    }
    if (isListening) {
      recognitionRef.current?.stop();
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.lang = 'en-IN';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.onstart = () => {
      setIsListening(true);
      toast("Listening...", { icon: '🎤', id: "voice-toast" });
    };
    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setMagicPrompt(transcript);
      setIsListening(false);
      handleMagicAdd(transcript);
    };
    recognition.onerror = (event) => {
      console.error("Speech Recognition Error:", event.error);
      setIsListening(false);
      if (event.error === 'not-allowed') {
        toast.error("Microphone access blocked. Please enable it in browser settings.", { duration: 5000 });
      } else if (event.error !== 'no-speech') {
        toast.error("Could not understand. Try again!");
      }
    };
    recognition.onend = () => {
      setIsListening(false);
    };
    recognitionRef.current = recognition;
    recognition.start();
  };

  return { startListening, isListening };
};
