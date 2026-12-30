import { motion } from "framer-motion";
import { SignupHeader } from "./SignupHeader";
import { SignupForm } from "./SignupForm";

/**
 * Main card: The Portal — glow behind the card, the signup header and
 * the sign-up form. Purely presentational.
 */
export const SignupCard = ({ formProps }) => (
  <motion.div
    initial={{ opacity: 0, scale: 0.92, rotate: 2 }}
    animate={{ opacity: 1, scale: 1, rotate: 0 }}
    transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1], delay: 0.1 }}
    className="relative z-10 w-full max-w-md px-4"
  >
    {/* Glow behind card */}
    <div className="absolute inset-0 bg-gradient-to-b from-indigo-500/10 to-transparent rounded-3xl blur-xl opacity-50 pointer-events-none"></div>

    <div className="relative bg-black/40 backdrop-blur-2xl border border-white/10 rounded-3xl p-8 md:p-10 shadow-2xl ring-1 ring-white/5">
      <SignupHeader />
      <SignupForm {...formProps} />
    </div>
  </motion.div>
);
