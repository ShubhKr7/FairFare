import { motion } from "framer-motion";
import { logo } from "./assets";
import { itemVariants } from "./animationVariants";

const BrandBadge = () => (
  <motion.div
    className="mb-8 flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/5 border border-white/10 backdrop-blur-sm"
    variants={itemVariants}
  >
    <img src={logo} alt="FairFare" className="w-3.5 h-3.5 opacity-70" />
    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
      FairFare
    </span>
  </motion.div>
);

export default BrandBadge;
