import { motion, AnimatePresence } from "framer-motion";
import { Camera, Upload } from "lucide-react";
import AvatarSelector from "../AvatarSelector";

const AvatarSection = ({
  preview,
  isHoveringPhoto,
  setIsHoveringPhoto,
  handleFileChange,
  handleAvatarSelect,
  profile,
  handleGenderChange,
  uploading,
}) => {
  return (
    <motion.div
      className="relative -mt-16 md:-mt-20 mb-8 flex flex-col items-center"
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
    >
      <div
        className="relative group cursor-pointer"
        onMouseEnter={() => setIsHoveringPhoto(true)}
        onMouseLeave={() => setIsHoveringPhoto(false)}
      >
        {/* Glowing Ring Effect */}
        <motion.div
          className="absolute -inset-1 rounded-full bg-gradient-to-br from-amber-300 via-yellow-500 to-amber-700 blur-md"
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 0.7, scale: 1 }}
          transition={{ delay: 0.35, duration: 0.5 }}
          whileHover={{ opacity: 1 }}
        />

        <motion.div
          className="relative w-24 h-24 md:w-36 md:h-36 rounded-full p-[3px] bg-gradient-to-br from-amber-200 via-yellow-400 to-amber-700 shadow-2xl"
          initial={{ scale: 0, rotate: -45 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: "spring", stiffness: 180, damping: 14, delay: 0.25 }}
          whileHover={{ scale: 1.04 }}
        >
          <div className="w-full h-full rounded-full bg-slate-900 overflow-hidden border-4 border-slate-900 relative">
            {preview ? (
              <img
                src={preview}
                alt="Profile"
                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110 opacity-90 group-hover:opacity-100"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-zinc-900">
                <Camera className="w-16 h-16 text-zinc-700" />
              </div>
            )}

            {/* Overlay for upload */}
            <AnimatePresence>
              {isHoveringPhoto && (
                <motion.div
                  className="absolute inset-0 bg-black/60 backdrop-blur-[2px] flex flex-col items-center justify-center"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ duration: 0.2 }}
                >
                  <Camera className="w-8 h-8 text-white mb-1" />
                  <span className="text-[10px] text-white/80 font-medium tracking-wide uppercase">
                    Change
                  </span>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>

        <input
          id="photo-upload"
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          className="hidden"
        />

        {/* Floating Action Button */}
        <motion.label
          htmlFor="photo-upload"
          className="absolute bottom-1 right-1 bg-zinc-100 text-zinc-950 rounded-full p-2.5 shadow-lg shadow-black/50 cursor-pointer hover:bg-white transition-all"
          whileHover={{ scale: 1.15 }}
          whileTap={{ scale: 0.9 }}
        >
          <Upload className="w-4 h-4" />
        </motion.label>
      </div>

      {/* --- DEFAULT AVATAR SELECTION --- */}
      <div className="mb-10 space-y-4">
        <AvatarSelector
          gender={profile.gender}
          setGender={(g) => handleGenderChange(g)}
          onSelectAvatar={handleAvatarSelect}
        />
      </div>
    </motion.div>
  );
};

export default AvatarSection;