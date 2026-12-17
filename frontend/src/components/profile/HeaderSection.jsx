import { motion } from "framer-motion";
import { ArrowLeft, Share2, Crown } from "lucide-react";

const HeaderSection = ({
  user,
  navigate,
  handleShareProfile,
}) => {
  // Only show Back/Share if gender is selected AND SAVED (persisted in user object)
  if (user?.gender) {
    return (
      <>
        <motion.button
          onClick={() => navigate(-1)}
          className="fixed top-6 left-6 z-50 group"
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          whileTap={{ scale: 0.9 }}
          whileHover={{ scale: 1.05 }}
        >
          <div className="relative p-3 rounded-full bg-zinc-900/50 backdrop-blur-md border border-white/10 shadow-xl hover:border-indigo-500/50 hover:bg-indigo-500/10 transition-all duration-300">
            <ArrowLeft className="h-5 w-5 text-zinc-400 group-hover:text-indigo-400 transition-colors" />
          </div>
        </motion.button>

        <motion.button
          onClick={handleShareProfile}
          className="fixed top-6 right-6 z-50 group"
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          whileTap={{ scale: 0.9, rotate: -15 }}
          whileHover={{ scale: 1.1 }}
        >
          <div className="relative p-3 rounded-full bg-zinc-900/50 backdrop-blur-md border border-white/10 shadow-xl hover:border-indigo-500/50 hover:bg-indigo-500/10 transition-all duration-300">
            <Share2 className="h-5 w-5 text-zinc-400 group-hover:text-indigo-400 transition-colors" />
          </div>
        </motion.button>
      </>
    );
  }

  return (
    <motion.div
      className="fixed top-6 left-6 z-50"
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <p className="text-red-500 font-bold text-sm bg-black/50 px-3 py-2 rounded-xl backdrop-blur-md border border-red-500/30 shadow-lg animate-pulse">
        Please select Gender & Update Profile to exit
      </p>
    </motion.div>
  );
};

export default HeaderSection;