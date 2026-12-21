/**
 * The full-screen "processing..." overlay shown while the AI parses the
 * recorded voice expense.
 *
 * Props: { isProcessingVoice }
 */
export const VoiceProcessing = ({ isProcessingVoice }) => {
  if (!isProcessingVoice) return null;

  return (
    <div className="fixed inset-0 z-[60] flex flex-col items-center justify-center bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative mb-8 w-24 h-24 animate-glow-pulse">
        <div className="absolute inset-0 border-4 border-indigo-500/30 rounded-full"></div>
        <div className="absolute inset-0 border-t-4 border-cyan-400 rounded-full animate-spin"></div>
        <div className="absolute inset-2 border-b-4 border-indigo-400 rounded-full animate-spin-reverse"></div>
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-2 h-2 bg-white rounded-full animate-ping"></div>
        </div>
      </div>
      <h3 className="text-2xl font-bold text-white tracking-tight animate-pulse text-center px-4">
        Processing... 🤖
      </h3>
      <p className="text-zinc-400 mt-4 text-sm max-w-xs text-center">
        Decoding your expense details.
      </p>
    </div>
  );
};

export default VoiceProcessing;
