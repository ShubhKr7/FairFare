import { motion } from "framer-motion";

const TrustFooter = () => (
  <motion.div
    className="text-center opacity-30"
    initial={{ opacity: 0 }}
    animate={{ opacity: 0.3 }}
    transition={{ delay: 0.8, duration: 0.5 }}
  >
    <p className="text-[10px] uppercase tracking-[0.3em] text-white font-light">
      Secured by FairFare
    </p>
  </motion.div>
);

export default TrustFooter;
