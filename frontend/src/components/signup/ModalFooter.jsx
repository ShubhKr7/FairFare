/**
 * Footer of the legal-documents modal: a single "Close" button.
 */
export const ModalFooter = ({ onClose }) => (
  <div className="p-6 border-t border-white/10 bg-white/5 flex justify-end">
    <button
      onClick={onClose}
      className="px-6 py-2 bg-white text-black font-medium rounded-lg hover:bg-white/90 transition-colors"
    >
      Close
    </button>
  </div>
);
