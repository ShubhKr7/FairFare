import { motion } from "framer-motion";
import {
  UserPlus,
  UserMinus,
  LogIn,
  ShieldCheck,
  Clock,
} from "lucide-react";
import { itemVariants } from "./animationVariants";

const ActionButton = ({
  currentUserId,
  userId,
  isFriend,
  requestSent,
  onClick,
}) => {
  const isSelf = currentUserId === userId;
  const canInteract = !requestSent && !isSelf;

  const buttonClass = `
    w-full py-3 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-all duration-200
    ${
      !currentUserId
        ? "bg-slate-100 text-slate-900 hover:bg-white border border-transparent"
        : isSelf
        ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 cursor-default"
        : isFriend
        ? "bg-transparent text-red-400 border border-red-500/30 hover:bg-red-500/10 hover:border-red-500/50"
        : requestSent
        ? "bg-transparent text-amber-400 border border-amber-500/30 cursor-default opacity-80"
        : "bg-indigo-600 text-white hover:bg-indigo-500 shadow-lg shadow-indigo-900/20"
    }
  `;

  return (
    <motion.button
      onClick={onClick}
      className={buttonClass}
      disabled={requestSent || isSelf}
      variants={itemVariants}
      whileTap={canInteract ? { scale: 0.96 } : {}}
      whileHover={canInteract ? { scale: 1.02 } : {}}
    >
      {!currentUserId ? (
        <LogIn className="w-4 h-4" />
      ) : isSelf ? (
        <ShieldCheck className="w-4 h-4" />
      ) : isFriend ? (
        <UserMinus className="w-4 h-4" />
      ) : requestSent ? (
        <Clock className="w-4 h-4" />
      ) : (
        <UserPlus className="w-4 h-4" />
      )}
      <span>
        {!currentUserId
          ? "Login to Connect"
          : isSelf
          ? "Yes, it's you!"
          : isFriend
          ? "Remove Connection"
          : requestSent
          ? "Request Sent"
          : "Add to Network"}
      </span>
    </motion.button>
  );
};

export default ActionButton;
