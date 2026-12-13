import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { X, Image as ImageIcon } from "lucide-react";

/**
 * Reusable modal for previewing an expense/transaction screenshot.
 * @param {{ tx: object | null, onClose: () => void }} props
 */
const ScreenshotModal = ({ tx, onClose }) => {
  const displayDate = tx?.date || tx?.createdAt;

  return createPortal(
    <AnimatePresence>
      {tx && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/95 backdrop-blur-md p-4 sm:p-6"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.92 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="relative w-full max-w-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="rounded-2xl overflow-hidden bg-zinc-900 border border-zinc-700 shadow-2xl">
              {/* Top banner */}
              <div className="flex items-center justify-between gap-3 px-4 py-3 bg-zinc-800 border-b border-zinc-700">
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-white truncate">
                    {tx.title || tx.description || "Expense Screenshot"}
                  </h3>
                  {displayDate && (
                    <p className="text-[11px] font-mono text-zinc-400 truncate">
                      {new Date(displayDate).toLocaleDateString()} ·{" "}
                      {new Date(displayDate).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {tx.amount !== undefined && tx.amount !== null && (
                    <span className="text-base font-mono font-bold text-indigo-400">
                      ₹{Number(tx.amount).toFixed(2)}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={onClose}
                    className="p-1.5 rounded-lg bg-zinc-700 text-zinc-300 hover:text-white hover:bg-zinc-600 transition-colors"
                    title="Close"
                    aria-label="Close image preview"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Image */}
              <div className="bg-zinc-950 flex items-center justify-center min-h-[200px] p-2">
                <img
                  src={tx.imageUrl}
                  alt="Expense screenshot"
                  referrerPolicy="no-referrer"
                  className="w-full max-h-[62vh] object-contain rounded"
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                    const fallback = e.currentTarget.nextElementSibling;
                    if (fallback) fallback.classList.remove("hidden");
                  }}
                />
                <div className="hidden text-center py-8 px-4">
                  <p className="text-sm text-zinc-400">
                    Unable to load screenshot preview.
                  </p>
                </div>
              </div>

              {/* Bottom banner */}
              <div className="flex items-center justify-between gap-3 px-4 py-3 bg-zinc-800 border-t border-zinc-700">
                <div className="flex items-center gap-2 text-[11px] text-zinc-400">
                  <ImageIcon className="w-3.5 h-3.5 text-indigo-400" />
                  <span>UPI Screenshot</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white transition-colors"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
};

export default ScreenshotModal;
