import { motion } from "framer-motion";
import logo from "../../../public/newIconV3-192x192.png";

/**
 * Header of the signup portal card: logo, "Create Account" title and
 * subtitle. Purely presentational.
 */
export const SignupHeader = () => (
  <div className="text-center mb-8">
    <motion.div
      initial={{ opacity: 0, scale: 0.5, rotate: -20 }}
      animate={{ opacity: 1, scale: 1, rotate: 0 }}
      transition={{ duration: 0.6, ease: [0.34, 1.56, 0.64, 1], delay: 0.3 }}
      className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-gradient-to-tr from-white/10 to-transparent border border-white/10 mb-4 shadow-lg"
    >
      <img src={logo} alt="FairFare" className="w-6 h-6 object-contain" />
    </motion.div>
    <h1 className="text-3xl font-bold text-white tracking-tight">Create Account</h1>
    <p className="text-white/40 text-sm mt-2">
      Join the future of social finance.
    </p>
  </div>
);
