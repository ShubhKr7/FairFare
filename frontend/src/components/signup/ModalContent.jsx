import { FaRobot } from "react-icons/fa";
import ReactMarkdown from "react-markdown";
import { PRIVACY_TEMPLATES, TERMS_TEMPLATES } from "./legalTemplates";

/**
 * Body of the legal-documents modal. Renders, in order:
 *   1. the AI "processing" spinner while summarizing,
 *   2. the random AI summary template (with a "View Full Legal Text"
 *      link) once it is done,
 *   3. the fetched legal document (or its loading/empty state).
 */
export const ModalContent = ({
  activeModal,
  isSummarizing,
  showSummary,
  summaryTemplateIndex,
  thinkingText,
  loadingDocs,
  privacyContent,
  termsContent,
  onExitSummary,
}) => {
  // The fetched document view (spinner / rendered markdown / empty state).
  // A plain function returning JSX — not a component type — so the DOM
  // subtree is not remounted on re-renders.
  const renderLegalDocument = (content, emptyLabel) => {
    if (loadingDocs) {
      return (
        <div className="flex items-center justify-center py-20">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-500"></div>
        </div>
      );
    }
    if (content) {
      return (
        <div className="prose prose-invert max-w-none">
          <div className="text-xs text-white/40 mb-6 pb-4 border-b border-white/10">
            Version: {content.version} | Last updated:{" "}
            {new Date(content.updatedAt).toLocaleString("en-US", {
              year: "numeric",
              month: "long",
              day: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            })}
          </div>
          <ReactMarkdown>{content.content}</ReactMarkdown>
        </div>
      );
    }
    return <p className="text-white/60 text-center py-10">{emptyLabel}</p>;
  };

  // The AI summary view, with its "View Full Legal Text" escape hatch.
  const renderSummary = (template) => (
    <>
      {template}
      <div className="pt-4 border-t border-white/10">
        <button
          onClick={onExitSummary}
          className="text-sm text-indigo-400 hover:text-indigo-300 underline underline-offset-4"
        >
          View Full Legal Text
        </button>
      </div>
    </>
  );

  return (
    <div className="p-6 max-h-[60vh] overflow-y-auto custom-scrollbar text-white/80 leading-relaxed space-y-4">
      {isSummarizing ? (
        <div className="flex flex-col items-center justify-center py-20 animate-in fade-in duration-300">
          <div className="relative w-16 h-16 mb-6">
            <div className="absolute inset-0 bg-indigo-500/20 rounded-full animate-ping"></div>
            <div className="relative flex items-center justify-center w-16 h-16 bg-gradient-to-tr from-indigo-500 to-purple-500 rounded-full shadow-lg shadow-indigo-500/30">
              <FaRobot className="text-2xl text-white animate-bounce" />
            </div>
          </div>
          <h3 className="text-xl font-medium text-white mb-2">AI Processing</h3>
          <p className="text-white/50 text-sm animate-pulse">{thinkingText}</p>
        </div>
      ) : showSummary ? (
        activeModal === "privacy" ? (
          renderSummary(PRIVACY_TEMPLATES[summaryTemplateIndex])
        ) : (
          renderSummary(TERMS_TEMPLATES[summaryTemplateIndex])
        )
      ) : activeModal === "privacy" ? (
        renderLegalDocument(privacyContent, "No Privacy Policy available")
      ) : (
        renderLegalDocument(termsContent, "No Terms & Conditions available")
      )}
    </div>
  );
};
