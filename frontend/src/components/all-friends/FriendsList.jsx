import { FixedSizeList as List } from "react-window";
import FriendCard from "../FriendCard";

/**
 * Virtualized friends list (falls back to the empty-state views).
 */
const EmptyFriends = () => (
  <div className="w-20 h-20 bg-indigo-500/10 border border-indigo-500/20 rounded-full flex items-center justify-center mb-5">
    <svg
      className="w-10 h-10 text-indigo-400"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={1.5}
        d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z"
      />
    </svg>
  </div>
);

const NoResults = ({ searchQuery }) => (
  <div className="w-16 h-16 bg-zinc-800/50 rounded-full flex items-center justify-center mb-4">
    <svg
      className="w-8 h-8 text-zinc-600"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={1.5}
        d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
      />
    </svg>
  </div>
);

const FriendsList = ({
  friends,
  sortedFriends,
  searchQuery,
  handleDeleteFriend,
}) => {
  if (sortedFriends.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-24 px-6 text-center">
        {friends.length === 0 ? (
          // No friends at all — guide them to the add button
          <>
            <EmptyFriends />
            <p className="text-white font-semibold text-lg mb-1">No friends yet</p>
            <p className="text-zinc-400 text-sm leading-relaxed max-w-xs">
              Tap the{" "}
              <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-indigo-600 text-white text-xs font-bold align-middle mx-0.5">+</span>
              {" "}button in the top right to add your first friend and start splitting expenses!
            </p>
          </>
        ) : (
          // Has friends but search returned nothing
          <>
            <NoResults searchQuery={searchQuery} />
            <p className="text-zinc-400 font-medium">No results for "{searchQuery}"</p>
            <p className="text-zinc-600 text-sm mt-1">Try a different name.</p>
          </>
        )}
      </div>
    );
  }

  return (
    <div className="h-full w-full">
      <List
        height={window.innerHeight - 200} // Dynamic height calculation (adjust based on header size)
        itemCount={sortedFriends.length}
        itemSize={90} // Increased height for the new expanded card design
        width="100%"
        className="custom-scrollbar px-2"
        innerElementType="div"
      >
        {({ index, style }) => {
          const f = sortedFriends[index];
          return (
            <div
              style={{
                ...style,
                paddingBottom: "8px",
                paddingTop: "8px",
                paddingLeft: "8px",
                paddingRight: "8px",
              }}
            >
              <FriendCard
                key={f.friend?._id || index}
                friend={f.friend}
                balance={f.balance}
                index={index}
                handleDeleteFriend={() => handleDeleteFriend(f.friend?._id)}
              />
            </div>
          );
        }}
      </List>
    </div>
  );
};

export default FriendsList;
