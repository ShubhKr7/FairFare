import { motion } from "framer-motion";

/**
 * Primary submit button. Disabled + labelled by the `loading` prop.
 */
export const LoginSubmitButton = ({ loading }) => (
  <motion.div
    initial={{ opacity: 0, y: 15 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.5, ease: "easeOut", delay: 0.75 }}
  >
    <button
      type="submit"
      disabled={loading}
      className={`relative w-full overflow-hidden rounded-xl py-4 font-semibold text-sm tracking-wide transition-all duration-300
      ${loading
          ? "bg-white/10 text-white/30 cursor-wait"
          : "bg-white text-black hover:bg-white/90 hover:scale-[1.02] shadow-[0_0_20px_rgba(255,255,255,0.3)]"
        }`}
    >
      <span className="relative z-10">
        {loading ? "Authenticating..." : "Sign In"}
      </span>
    </button>
  </motion.div>
);
