import { motion } from "framer-motion";
import { Copy } from "lucide-react";
import { itemVariants } from "./animationVariants";

// Reusable copyable data row used for Username and Email fields
const CopyField = ({ label, value, icon, onCopy, truncate = false }) => (
  <motion.div className="group" variants={itemVariants}>
    <label className="block text-xs font-medium text-slate-500 mb-1.5 ml-1">
      {label}
    </label>
    <motion.button
      onClick={() => onCopy(value)}
      className="w-full flex items-center justify-between p-3 rounded-xl bg-slate-950/50 border border-slate-800 hover:border-indigo-500/50 hover:bg-slate-950 transition-all group-hover:shadow-sm"
      whileTap={{ scale: 0.98 }}
    >
      <div
        className={`flex items-center gap-3 ${truncate ? "overflow-hidden mr-2" : ""}`}
      >
        <div className="p-1.5 rounded-md bg-slate-900 text-slate-400">
          {icon}
        </div>
        <span className="text-sm text-slate-200 font-mono">{value}</span>
      </div>
      <Copy className="w-4 h-4 text-slate-600 group-hover:text-indigo-400 transition-colors shrink-0" />
    </motion.button>
  </motion.div>
);

export default CopyField;
