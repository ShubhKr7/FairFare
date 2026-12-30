import { ModalHeader } from "./ModalHeader";
import { ModalContent } from "./ModalContent";
import { ModalFooter } from "./ModalFooter";

/**
 * The Terms & Privacy legal-documents modal (overlay, header, body and
 * footer). Purely presentational — every behaviour arrives through props.
 */
export const LegalModal = ({
  activeModal,
  isSummarizing,
  showSummary,
  summaryTemplateIndex,
  thinkingText,
  loadingDocs,
  privacyContent,
  termsContent,
  onSummarize,
  onExitSummary,
  onClose,
}) => (
  <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
    <div
      className="absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
      onClick={onClose}
    ></div>

    <div className="relative w-full max-w-2xl bg-[#0a0a0a] border border-white/10 rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-300">
      <ModalHeader
        activeModal={activeModal}
        isSummarizing={isSummarizing}
        showSummary={showSummary}
        onSummarize={onSummarize}
        onClose={onClose}
      />

      <ModalContent
        activeModal={activeModal}
        isSummarizing={isSummarizing}
        showSummary={showSummary}
        summaryTemplateIndex={summaryTemplateIndex}
        thinkingText={thinkingText}
        loadingDocs={loadingDocs}
        privacyContent={privacyContent}
        termsContent={termsContent}
        onExitSummary={onExitSummary}
      />

      <ModalFooter onClose={onClose} />
    </div>
  </div>
);
