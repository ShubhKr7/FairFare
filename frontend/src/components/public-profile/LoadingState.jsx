import { motion } from "framer-motion";

const LoadingState = () => (
  <motion.div
    className="min-h-screen flex flex-col items-center justify-center bg-slate-950 text-slate-200 gap-4"
    initial={{ opacity: 0 }}
    animate={{ opacity: 1 }}
    transition={{ duration: 0.3 }}
  >
    <motion.div
      className="w-12 h-12 border-4 border-slate-800 border-t-indigo-500 rounded-full"
      animate={{ rotate: 360 }}
      transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
    />
    <motion.div
      className="text-sm font-medium text-slate-500"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2 }}
    >
      Loading Profile...
    </motion.div>
  </motion.div>
);

export default LoadingState;
