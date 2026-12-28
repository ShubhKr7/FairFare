import { motion } from "framer-motion";
import { containerVariants } from "./animationVariants";
import BrandBadge from "./BrandBadge";
import ProfilePhoto from "./ProfilePhoto";
import UserInfo from "./UserInfo";
import DataFields from "./DataFields";
import SharedTransactionBanner from "./SharedTransactionBanner";
import ActionButton from "./ActionButton";
import TrustFooter from "./TrustFooter";

const ProfileCard = ({
  profilePhotoUrl,
  username,
  email,
  onShowPhotoToggle,
  onCopy,
  currentUserId,
  userId,
  isFriend,
  requestSent,
  onPrimaryAction,
  fromTransactions,
}) => (
  <motion.div
    className="relative z-10 w-full max-w-sm mx-4 perspective-1000"
    initial={{ opacity: 0, y: 40, scale: 0.95 }}
    animate={{ opacity: 1, y: 0, scale: 1 }}
    transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1], delay: 0.1 }}
  >
    <div className="relative bg-gradient-to-b from-slate-800/40 to-slate-950/80 backdrop-blur-2xl border border-white/10 rounded-[2.5rem] shadow-2xl mb-2 overflow-hidden group hover:border-white/20 transition-colors duration-500">
      {/* Decorative Top Highlight */}
      <motion.div
        className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-cyan-500/50 to-transparent"
        initial={{ opacity: 0, scaleX: 0 }}
        animate={{ opacity: 0.5, scaleX: 1 }}
        transition={{ duration: 0.8, delay: 0.4 }}
      />

      <motion.div
        className="flex flex-col items-center pt-12 pb-10 px-8"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        <BrandBadge />
      </motion.div>

      <motion.div
        className="px-6 pb-8"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        <ProfilePhoto
          profilePhotoUrl={profilePhotoUrl}
          onPhotoClick={() => onShowPhotoToggle(true)}
        />
        <UserInfo username={username} />
        <DataFields username={username} email={email} onCopy={onCopy} />
        <SharedTransactionBanner
          fromTransactions={fromTransactions}
          isFriend={isFriend}
          currentUserId={currentUserId}
          userId={userId}
          username={username}
        />
        <ActionButton
          currentUserId={currentUserId}
          userId={userId}
          isFriend={isFriend}
          requestSent={requestSent}
          onClick={onPrimaryAction}
        />
      </motion.div>
    </div>

    <TrustFooter />
  </motion.div>
);

export default ProfileCard;
