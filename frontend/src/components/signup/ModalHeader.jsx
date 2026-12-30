import { FaMagic } from "react-icons/fa";

/**
 * Header of the legal-documents modal: title, "Summarize with AI"
 * trigger (hidden while the AI flow is active) and the close button.
 */
export const ModalHeader = ({
  activeModal,
  isSummarizing,
  showSummary,
  onSummarize,
  onClose,
}) => (
  <div className="flex items-center justify-between p-6 border-b border-white/10 bg-white/5">
    <h2 className="text-xl font-bold text-white">
      {activeModal === "privacy"
        ? "Privacy Policy"
        : "Terms & Conditions"}
    </h2>
    {!isSummarizing && !showSummary && (
      <button
        onClick={onSummarize}
        className="flex items-center gap-2 px-3 py-1.5 bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/30 rounded-full text-xs font-medium text-indigo-300 hover:text-indigo-200 transition-all mr-6"
      >
        <FaMagic /> Summarize with AI
      </button>
    )}
    <button
      onClick={onClose}
      className="text-white/50 hover:text-white transition-colors p-1"
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        className="h-6 w-6"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M6 18L18 6M6 6l12 12"
        />
      </svg>
    </button>
  </div>
);
