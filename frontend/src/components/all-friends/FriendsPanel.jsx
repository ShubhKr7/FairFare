import { motion } from "framer-motion";
import SelfCard from "./SelfCard";
import FriendsList from "./FriendsList";

/**
 * Friends panel: the animated container holding the "You" self card
 * plus the virtualized friends list / empty states.
 */
const FriendsPanel = ({ user, navigate, friends, sortedFriends, searchQuery, handleDeleteFriend }) => (
  <motion.div
    initial={{ opacity: 0, y: 20, scale: 0.97 }}
    animate={{ opacity: 1, y: 0, scale: 1 }}
    transition={{ duration: 0.5, ease: "easeOut", delay: 0.3 }}
    className="min-h-[60vh] bg-zinc-900/30 border border-white/5 rounded-2xl overflow-hidden backdrop-blur-sm relative"
  >
    {/* --- "You" Self Card --- */}
    <SelfCard user={user} navigate={navigate} />

    <FriendsList
      friends={friends}
      sortedFriends={sortedFriends}
      searchQuery={searchQuery}
      handleDeleteFriend={handleDeleteFriend}
    />
  </motion.div>
);

export default FriendsPanel;
