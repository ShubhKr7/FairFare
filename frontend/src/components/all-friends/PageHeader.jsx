import { FaArrowLeft } from "react-icons/fa";
import { motion } from "framer-motion";

/**
 * Page header: back button + centered "Your Contacts" heading.
 */
const PageHeader = ({ handleBack }) => (
  <motion.div
    initial={{ opacity: 0, scaleX: 0.6 }}
    animate={{ opacity: 1, scaleX: 1 }}
    transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
    className="relative flex items-center justify-center mb-8"
  >
    {/* Back Button */}
    <div className="absolute left-0">
      <button
        onClick={handleBack}
        className="p-2.5 rounded-full bg-zinc-900 border border-white/10 hover:bg-zinc-800 hover:border-white/20 text-zinc-400 hover:text-white transition-all duration-300 shadow-lg shadow-black/20"
        title="Back to Dashboard"
      >
        <FaArrowLeft className="text-sm" />
      </button>
    </div>

    {/* Centered Heading */}
    <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
      Your Contacts
    </h1>
  </motion.div>
);

export default PageHeader;
