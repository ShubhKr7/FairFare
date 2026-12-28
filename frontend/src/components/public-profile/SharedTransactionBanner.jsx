import { AnimatePresence, motion } from "framer-motion";

const SharedTransactionBanner = ({ fromTransactions, isFriend, currentUserId, userId, username }) => {
  const shouldShow =
    fromTransactions &&
    !isFriend &&
    currentUserId &&
    currentUserId !== userId;

  return (
    <AnimatePresence>
      {shouldShow && (
        <motion.div
          className="mb-6 p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-center"
          initial={{ opacity: 0, height: 0, marginBottom: 0 }}
          animate={{ opacity: 1, height: "auto", marginBottom: 24 }}
          exit={{ opacity: 0, height: 0, marginBottom: 0 }}
          transition={{ duration: 0.4 }}
        >
          <p className="text-sm text-amber-300 font-medium">
            🔗 You opened a shared transaction link
          </p>
          <p className="text-xs text-amber-400/70 mt-1">
            Add <strong className="text-white">{username}</strong> as a friend
            to start tracking expenses together.
          </p>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default SharedTransactionBanner;
