import { motion } from "framer-motion";
import { LoginHeader } from "./LoginHeader";
import { LoginForm } from "./LoginForm";

/**
 * Main card: The Portal — glowing border, the login header, the
 * credentials form, and the footer text. Purely presentational.
 */
export const LoginCard = ({ formProps }) => (
  <motion.div
    initial={{ opacity: 0, y: 40, scale: 0.95 }}
    animate={{ opacity: 1, y: 0, scale: 1 }}
    transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1], delay: 0.1 }}
    className="relative z-10 w-full max-w-md p-1"
  >
    {/* Glowing Border Effect */}
    <div className="absolute inset-0 bg-gradient-to-b from-white/20 to-transparent rounded-3xl blur-sm opacity-50 pointer-events-none"></div>

    <div className="relative mb-3 bg-black/40 backdrop-blur-2xl border border-white/10 rounded-3xl p-8 md:p-12 shadow-2xl ring-1 ring-white/5">
      {/* Header */}
      <LoginHeader />

      {/* Form */}
      <LoginForm {...formProps} />
    </div>

    {/* Footer Text */}
    <motion.p
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5, delay: 1 }}
      className="text-center text-white/20 text-xs"
    >
      Secured by FairFare Identity Services
    </motion.p>
  </motion.div>
);
