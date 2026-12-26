import { motion } from "framer-motion";

/**
 * Background: The Digital Aurora — two blurred gradient orbs plus a
 * subtle grain overlay. Purely decorative, no props.
 */
export const AuroraBackground = () => (
  <div className="absolute inset-0 z-0">
    <motion.div
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 0.2, scale: 1 }}
      transition={{ duration: 2, ease: "easeOut" }}
      className="absolute top-[-20%] left-[-10%] w-[70%] h-[70%] bg-purple-900/20 rounded-full blur-[120px] animate-pulse-slow"
    />
    <motion.div
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 0.2, scale: 1 }}
      transition={{ duration: 2, ease: "easeOut", delay: 0.3 }}
      className="absolute bottom-[-20%] right-[-10%] w-[70%] h-[70%] bg-blue-900/20 rounded-full blur-[120px] animate-pulse-slow delay-1000"
    />
    {/* Starfield overlay */}
    <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-[0.05]"></div>

    {/* Animation Styles */}
    <style>{`
      @keyframes pulse-slow {
        0%, 100% { opacity: 0.2; transform: scale(1); }
        50% { opacity: 0.3; transform: scale(1.1); }
      }
      .animate-pulse-slow {
        animation: pulse-slow 8s ease-in-out infinite;
      }
    `}</style>
  </div>
);
