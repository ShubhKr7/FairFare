import { motion } from "framer-motion";

/**
 * Email input field. Controlled via props.
 */
export const EmailField = ({ value, onChange }) => (
  <motion.div
    initial={{ opacity: 0, x: -25 }}
    animate={{ opacity: 1, x: 0 }}
    transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1], delay: 0.5 }}
    className="space-y-1"
  >
    <label
      htmlFor="email"
      className="text-xs font-medium text-white/50 uppercase tracking-wider ml-1"
    >
      Email
    </label>
    <div className="relative group">
      <input
        id="email"
        name="email"
        type="email"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="name@example.com"
        className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3.5 text-white placeholder-white/20 focus:outline-none focus:bg-white/10 focus:border-white/20 transition-all duration-300"
      />
      {/* Subtle shine on hover */}
      <div className="absolute inset-0 rounded-xl ring-1 ring-white/0 group-hover:ring-white/10 pointer-events-none transition-all duration-300"></div>
    </div>
  </motion.div>
);
