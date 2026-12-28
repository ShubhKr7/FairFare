import { motion } from "framer-motion";
import { UserMinus } from "lucide-react";

const ErrorState = ({ onReturnClick }) => (
  <motion.div
    className="min-h-screen flex flex-col items-center justify-center bg-slate-950 p-6"
    initial={{ opacity: 0 }}
    animate={{ opacity: 1 }}
    transition={{ duration: 0.3 }}
  >
    <motion.div
      className="bg-slate-900 border border-slate-800 p-8 rounded-2xl text-center max-w-sm w-full shadow-xl"
      initial={{ opacity: 0, scale: 0.9, y: 20 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 200, damping: 20, delay: 0.1 }}
    >
      <motion.div
        className="w-16 h-16 bg-red-500/10 rounded-full flex items-center justify-center mx-auto mb-4"
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ type: "spring", stiffness: 250, damping: 15, delay: 0.3 }}
      >
        <UserMinus className="w-8 h-8 text-red-500" />
      </motion.div>
      <h1 className="text-slate-100 text-xl font-semibold mb-2">
        User Not Found
      </h1>
      <p className="text-slate-400 mb-6 text-sm">
        The profile you are looking for does not exist or is private.
      </p>
      <motion.button
        onClick={onReturnClick}
        className="w-full px-4 py-2.5 bg-slate-100 text-slate-900 font-medium rounded-lg hover:bg-slate-200 transition-colors"
        whileTap={{ scale: 0.97 }}
        whileHover={{ scale: 1.02 }}
      >
        Return to Dashboard
      </motion.button>
    </motion.div>
  </motion.div>
);

export default ErrorState;
