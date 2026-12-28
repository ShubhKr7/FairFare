import { motion, AnimatePresence } from "framer-motion";
import { userIcon } from "./assets";

const PhotoLightbox = ({ showPhoto, profilePhotoUrl, onClose }) => (
  <AnimatePresence>
    {showPhoto && (
      <motion.div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-sm p-4 cursor-zoom-out"
        onClick={onClose}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.25 }}
      >
        <motion.img
          src={profilePhotoUrl || userIcon}
          alt="Enlarged Profile"
          className="max-w-full max-h-[90vh] object-contain rounded-2xl shadow-2xl"
          initial={{ scale: 0.7, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.7, opacity: 0 }}
          transition={{ type: "spring", stiffness: 200, damping: 20 }}
        />
      </motion.div>
    )}
  </AnimatePresence>
);

export default PhotoLightbox;
