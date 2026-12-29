import { Link } from "react-router-dom";
import { motion } from "framer-motion";

/**
 * "Create account" / "Forgot password?" links under the form.
 */
export const AuthLinks = () => (
  <motion.div
    initial={{ opacity: 0 }}
    animate={{ opacity: 1 }}
    transition={{ duration: 0.4, delay: 0.7 }}
    className="flex items-center justify-between pt-2"
  >
    <Link
      to="/sign-up"
      className="text-sm text-white/40 hover:text-white transition-colors"
    >
      Create account
    </Link>
    <Link
      to="/forgot-password"
      className="text-sm text-white/40 hover:text-white transition-colors"
    >
      Forgot password?
    </Link>
  </motion.div>
);
