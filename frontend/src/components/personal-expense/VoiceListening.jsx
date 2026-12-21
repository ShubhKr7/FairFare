import { Mic } from "lucide-react";
import toast from "react-hot-toast";

/**
 * The full-screen "listening..." overlay shown while the Speech API
 * captures the user's voice.
 *
 * Props: { isListening, recognitionRef, setIsListening, handleStopListening }
 */
export const VoiceListening = ({
  isListening,
  recognitionRef,
  setIsListening,
  handleStopListening,
}) => {
  if (!isListening) return null;

  return (
    <div className="fixed inset-0 z-[60] flex flex-col items-center justify-center bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative">
        <div className="absolute inset-0 bg-indigo-500 rounded-full animate-ping opacity-75 blur-xl"></div>
        <div className="absolute inset-0 bg-cyan-500 rounded-full animate-ping delay-75 opacity-50 blur-lg"></div>
        <div className="relative w-24 h-24 bg-gradient-to-br from-indigo-600 to-cyan-500 rounded-full flex items-center justify-center shadow-2xl border-4 border-white/10">
          <Mic className="w-10 h-10 text-white animate-bounce" />
        </div>
      </div>
      <h3 className="mt-8 text-2xl font-bold text-white tracking-tight animate-pulse">
        Listening...
      </h3>
      <p className="text-zinc-400 mt-2 text-sm italic">
        Say "Groceries 500"
      </p>
      <div className="flex flex-col items-center gap-4 mt-8 w-full max-w-xs">
        <button
          onClick={handleStopListening}
          className="w-full py-3 bg-red-600 hover:bg-red-700 text-white rounded-full font-bold shadow-lg transition-all transform hover:scale-105 active:scale-95 flex items-center justify-center gap-2"
        >
          <div className="w-4 h-4 bg-white rounded-sm"></div>
          Stop Listening
        </button>
        <button
          onClick={() => {
            if (recognitionRef.current) recognitionRef.current.abort();
            setIsListening(false);
            toast.dismiss("voice-toast");
          }}
          className="text-zinc-500 hover:text-white text-sm transition-colors py-2 px-4"
        >
          Cancel
        </button>
      </div>
    </div>
  );
};

export default VoiceListening;
