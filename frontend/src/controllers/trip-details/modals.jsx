import { X, Trash2 } from "lucide-react";

/**
 * Render leave confirmation modal.
 */
export const LeaveConfirmationModal = ({
  showLeaveConfirmation,
  setShowLeaveConfirmation,
  handleLeaveGroup,
}) => {
  if (!showLeaveConfirmation) return null;

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in">
      <div className="bg-zinc-900 border border-red-500/30 p-6 rounded-2xl max-w-sm w-full shadow-2xl shadow-red-900/10">
        <h3 className="text-xl font-bold text-white mb-2">
          Abort Mission?
        </h3>
        <p className="text-zinc-400 text-sm mb-6 leading-relaxed">
          Leaving this group will remove your access to all shared expenses
          and analytics. This action cannot be undone.
        </p>
        <div className="flex gap-3">
          <button
            onClick={() => setShowLeaveConfirmation(false)}
            className="flex-1 py-2.5 rounded-lg border border-zinc-700 text-zinc-300 font-medium hover:bg-zinc-800 transition-colors"
          >
            Stay
          </button>
          <button
            onClick={() => {
              setShowLeaveConfirmation(false);
              handleLeaveGroup();
            }}
            className="flex-1 py-2.5 rounded-lg bg-red-600 text-white font-bold hover:bg-red-500 shadow-lg shadow-red-900/20 transition-all"
          >
            Leave Group
          </button>
        </div>
      </div>
    </div>
  );
};

/**
 * Render archive confirmation modal.
 */
export const ArchiveConfirmationModal = ({
  showArchiveConfirmation,
  setShowArchiveConfirmation,
  isArchived,
  isArchiving,
  handleToggleArchive,
  setTripDetails,
}) => {
  const handleArchive = () => {
    handleToggleArchive(isArchived, setTripDetails);
  };

  if (!showArchiveConfirmation) return null;

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in">
      <div
        className={`bg-zinc-900 p-6 rounded-2xl max-w-sm w-full shadow-2xl border ${
          isArchived
            ? "border-emerald-500/30 shadow-emerald-900/10"
            : "border-amber-500/30 shadow-amber-900/10"
        }`}
      >
        <div
          className={`w-12 h-12 rounded-full flex items-center justify-center mb-4 border ${
            isArchived
              ? "bg-emerald-500/10 border-emerald-500/20"
              : "bg-amber-500/10 border-amber-500/20"
          }`}
        >
          <svg
            className={`w-6 h-6 ${
              isArchived ? "text-emerald-400" : "text-amber-400"
            }`}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            {isArchived ? (
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"
              />
            ) : (
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"
              />
            )}
          </svg>
        </div>
        <h3 className="text-xl font-bold text-white mb-1">
          {isArchived ? "Unarchive this group?" : "Archive this group?"}
        </h3>
        <p className="text-zinc-400 text-sm mb-3 leading-relaxed">
          {isArchived
            ? "This group will be restored to your active trips list. Everything is still intact."
            : "This group will be hidden from your dashboard and trips list. " +
              <span className="text-zinc-200 font-medium">
                Everything stays intact
              </span>
              + " — members, expenses, and balances are untouched."
        }</p>
        {!isArchived && (
          <p className="text-zinc-600 text-xs mb-6 leading-relaxed border-t border-white/5 pt-3">
            You can unarchive it anytime from the Archived Trips section.
          </p>
        )}
        <div
          className={`flex gap-3 ${isArchived ? "mt-6" : ""}`}
        >
          <button
            onClick={() => setShowArchiveConfirmation(false)}
            disabled={isArchiving}
            className="flex-1 py-2.5 rounded-lg border border-zinc-700 text-zinc-300 font-medium hover:bg-zinc-800 transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            onClick={handleArchive}
            disabled={isArchiving}
            className={`flex-1 py-2.5 rounded-lg text-white font-bold shadow-lg transition-all disabled:opacity-50 ${
              isArchived
                ? "bg-emerald-600 hover:bg-emerald-500 shadow-emerald-900/20"
                : "bg-amber-600 hover:bg-amber-500 shadow-amber-900/20"
            }`}
          >
            {isArchiving
              ? "Please wait..."
              : isArchived
              ? "Unarchive"
              : "Archive"}
          </button>
        </div>
      </div>
    </div>
  );
};

/**
 * Render banner delete confirmation modal.
 */
export const BannerDeleteConfirmModal = ({
  showBannerDeleteConfirm,
  setShowBannerDeleteConfirm,
  isUploadingBanner,
  handleBannerDelete,
}) => {
  if (!showBannerDeleteConfirm) return null;

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in">
      <div className="bg-zinc-900 border border-red-500/30 p-6 rounded-2xl max-w-sm w-full shadow-2xl shadow-red-900/10">
        <div className="w-12 h-12 rounded-full flex items-center justify-center mb-4 bg-red-500/10 border border-red-500/20">
          <Trash2 className="w-6 h-6 text-red-400" />
        </div>
        <h3 className="text-xl font-bold text-white mb-2">
          Remove cover image?
        </h3>
        <p className="text-zinc-400 text-sm mb-6 leading-relaxed">
          The cover image will be permanently deleted. This action cannot be undone.
        </p>
        <div className="flex gap-3">
          <button
            onClick={() => setShowBannerDeleteConfirm(false)}
            disabled={isUploadingBanner}
            className="flex-1 py-2.5 rounded-lg border border-zinc-700 text-zinc-300 font-medium hover:bg-zinc-800 transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            onClick={() => {
              setShowBannerDeleteConfirm(false);
              handleBannerDelete();
            }}
            disabled={isUploadingBanner}
            className="flex-1 py-2.5 rounded-lg bg-red-600 text-white font-bold hover:bg-red-500 shadow-lg shadow-red-900/20 transition-all disabled:opacity-50"
          >
            {isUploadingBanner ? "Deleting..." : "Delete"}
          </button>
        </div>
      </div>
    </div>
  );
};

/**
 * Banner lightbox modal handler.
 * Returns handlers for lightbox functionality.
 */
export const useBannerLightboxActions = () => {
  return {};
};