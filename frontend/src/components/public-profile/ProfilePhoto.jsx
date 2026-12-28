import { motion } from "framer-motion";
import { ShieldCheck } from "lucide-react";
import { userIcon } from "./assets";
import { itemVariants } from "./animationVariants";

const ProfilePhoto = ({ profilePhotoUrl, onPhotoClick }) => (
  <motion.div
    className="relative -mt-16 mb-4 flex justify-center"
    variants={itemVariants}
  >
    <motion.div
      className="relative w-32 h-32 p-1 rounded-full bg-slate-900 border-4 border-slate-900"
      initial={{ scale: 0, rotate: -30 }}
      animate={{ scale: 1, rotate: 0 }}
      transition={{ type: "spring", stiffness: 200, damping: 15, delay: 0.25 }}
      whileHover={{ scale: 1.05 }}
    >
      <img
        src={profilePhotoUrl || userIcon}
        alt="Profile"
        onClick={onPhotoClick}
        className="w-full h-full rounded-full object-cover bg-slate-800 cursor-pointer hover:opacity-90 transition-opacity"
      />
      {/* Verified Tick */}
      <motion.div
        className="absolute bottom-1 right-1 bg-indigo-500 text-white p-1 rounded-full border-[3px] border-slate-900"
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{
          type: "spring",
          stiffness: 300,
          damping: 12,
          delay: 0.55,
        }}
      >
        <ShieldCheck className="w-3.5 h-3.5" />
      </motion.div>
    </motion.div>
  </motion.div>
);

export default ProfilePhoto;
