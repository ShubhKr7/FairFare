import { motion } from "framer-motion";
import logo from "../../../public/newIconV3-192x192.png";

/**
 * Header of the login portal card: logo, "Welcome Back" title and
 * subtitle. Purely presentational.
 */
export const LoginHeader = () => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.5, ease: "easeOut", delay: 0.35 }}
    className="text-center mb-10"
  >
    <motion.div
      initial={{ opacity: 0, scale: 0.5, rotate: -20 }}
      animate={{ opacity: 1, scale: 1, rotate: 0 }}
      transition={{ duration: 0.6, ease: [0.34, 1.56, 0.64, 1], delay: 0.4 }}
      className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-gradient-to-tr from-white/10 to-transparent border border-white/10 mb-6 shadow-lg"
    >
      <img
        src={logo}
        alt="FairFare"
        className="w-6 h-6 object-contain drop-shadow-md"
      />
    </motion.div>
    <h1 className="text-3xl md:text-4xl font-bold text-white tracking-tight mb-2">
      Welcome Back
    </h1>
    <p className="text-white/40 text-sm">
      Enter your credentials to access the vault.
    </p>
  </motion.div>
);
