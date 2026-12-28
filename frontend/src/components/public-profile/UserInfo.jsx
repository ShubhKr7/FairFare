import { motion } from "framer-motion";
import { itemVariants } from "./animationVariants";

const UserInfo = ({ username }) => (
  <motion.div className="text-center mb-8" variants={itemVariants}>
    <h2 className="text-xl font-bold text-white mb-1">
      {username || "Unknown User"}
    </h2>
    <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">
      Verified Member
    </p>
  </motion.div>
);

export default UserInfo;
