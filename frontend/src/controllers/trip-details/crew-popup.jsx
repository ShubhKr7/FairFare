import { useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Link } from "react-router-dom";
import { X, ArrowUpRight } from "lucide-react";

/**
 * Render crew popup component (inline modal).
 */
export const CrewPopup = ({
  showCrewPopup,
  setShowCrewPopup,
  members,
  handleAddMember,
  handleRemoveMember,
  currentUser,
}) => {
  if (!showCrewPopup) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center z-[100] p-4"
        onClick={() => setShowCrewPopup(false)}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          transition={{ duration: 0.2, ease: "easeOut" }}
          className="bg-zinc-900 border border-white/10 rounded-3xl max-w-md w-full shadow-2xl relative overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            onClick={() => setShowCrewPopup(false)}
            className="absolute top-4 right-4 p-2 rounded-full hover:bg-white/10 text-zinc-500 hover:text-white transition-all z-10"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="p-6 sm:p-8">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                The Crew
                <span className="text-xs bg-zinc-800 text-zinc-400 px-2.5 py-1 rounded-full border border-white/5">
                  {members.length}
                </span>
              </h2>
            </div>

            <div className="space-y-3 max-h-[400px] overflow-y-auto custom-scrollbar pr-2">
              {members.length > 0 ? (
                members.map((member, index) => {
                  const isCurrentUser =
                    currentUser && member._id === currentUser._id;
                  const photoUrl = isCurrentUser
                    ? currentUser?.profilePhotoUrl ||
                      member?.profilePhotoUrl
                    : member?.profilePhotoUrl ||
                      (currentUser?.friends?.find(
                        (f) =>
                          (f.friend?._id || f.friend) === member._id
                      )?.friend?.profilePhotoUrl);
                  const memberName =
                    typeof member === "string"
                      ? member
                      : member?.username || "";
                  const memberInitial =
                    typeof member === "string"
                      ? member.charAt(0)
                      : member?.username?.charAt(0) || "?";

                  return (
                    <div
                      key={index}
                      onClick={() => setShowCrewPopup(false)}
                    >
                      <Link
                        to={
                          isCurrentUser
                            ? `/personal-expenses`
                            : `/transaction-history/${member._id}`
                        }
                      >
                        <div className="flex items-center gap-3 p-2 rounded-xl hover:bg-white/5 transition-colors group cursor-pointer">
                          {photoUrl ? (
                            <img
                              src={photoUrl}
                              alt={memberName}
                              className="w-10 h-10 rounded-full object-cover border border-white/10 shadow-inner group-hover:border-indigo-500/50 transition-colors shrink-0"
                              onError={(e) => {
                                e.currentTarget.style.display = "none";
                                if (
                                  e.currentTarget.nextElementSibling
                                ) {
                                  e.currentTarget.nextElementSibling.style.display =
                                    "flex";
                                }
                              }}
                            />
                          ) : null}
                          <div
                            className={`w-10 h-10 rounded-full bg-zinc-800 border border-white/10 flex items-center justify-center text-indigo-400 font-bold text-sm shadow-inner group-hover:border-indigo-500/50 transition-colors shrink-0 ${
                              photoUrl ? "hidden" : ""
                            }`}
                          >
                            {memberInitial}
                          </div>
                          <span className="text-sm text-zinc-300 font-medium truncate flex-1">
                            {memberName}
                            {isCurrentUser && (
                              <span className="ml-2 text-[10px] text-indigo-400 font-bold uppercase">
                                (You)
                              </span>
                            )}
                          </span>
                          <ArrowUpRight className="w-4 h-4 text-zinc-500 group-hover:text-indigo-400 transition-colors shrink-0" />
                        </div>
                      </Link>
                    </div>
                  );
                })
              ) : (
                <p className="text-zinc-500 italic text-sm py-4">
                  Flying solo?
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4 mt-8 pt-6 border-t border-white/5">
              <button
                onClick={() => {
                  setShowCrewPopup(false);
                  handleAddMember();
                }}
                className="flex items-center justify-center gap-2 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-bold uppercase transition-all active:scale-95"
              >
                + Add Member
              </button>
              <button
                onClick={() => {
                  setShowCrewPopup(false);
                  handleRemoveMember();
                }}
                className="flex items-center justify-center gap-2 py-2.5 rounded-xl border border-zinc-700 hover:bg-zinc-800 text-zinc-400 text-xs font-bold uppercase transition-all active:scale-95"
              >
                - Remove
              </button>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};