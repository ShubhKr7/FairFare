import { motion } from "framer-motion";

/**
 * "OR" divider between the sign-in form and the Google button.
 */
export const OrDivider = () => (
  <motion.div
    initial={{ opacity: 0, scaleX: 0 }}
    animate={{ opacity: 1, scaleX: 1 }}
    transition={{ duration: 0.5, ease: "easeOut", delay: 0.8 }}
    className="relative flex items-center py-2 transition-all duration-500"
  >
    <div className="flex-grow border-t border-white/10"></div>
    <span className="flex-shrink-0 mx-4 text-white/30 text-xs font-medium uppercase tracking-widest">
      OR
    </span>
    <div className="flex-grow border-t border-white/10"></div>
  </motion.div>
);
