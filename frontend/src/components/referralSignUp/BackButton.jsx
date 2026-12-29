import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { FaHome } from "react-icons/fa";

/**
 * Navigation: Home button — sends the user back to the landing page.
 * Uses its own navigate instance so the page stays logic-free.
 */
export const BackButton = () => {
  const navigate = useNavigate();

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: [0, 0.6, 0.2, 1] }}
      transition={{ duration: 0.6, ease: "easeOut" }}
      className="absolute top-8 left-8 z-50"
    >
      <button
        onClick={() => navigate("/")}
        className="group flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 border border-white/10 hover:bg-white/10 hover:border-white/20 transition-all duration-300 backdrop-blur-md"
      >
        <FaHome className="text-white/70 group-hover:text-white transition-colors" />
        <span className="text-sm font-medium text-white/70 group-hover:text-white transition-colors">
          Home
        </span>
      </button>
    </motion.div>
  );
};
