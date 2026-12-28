import { useNavigate, useLocation } from "react-router-dom";
import { useAllFriendsStates } from "../hooks/all-friends/useAllFriendsStates";
import {
  useLoadUser,
  useSyncUser,
  usePollBalances,
  useScrollEffects,
  useDeleteFriend,
  useFriendsList,
  useNavigation,
} from "../controllers/all-friends";
import {
  BackgroundEffects,
  PageHeader,
  SearchBar,
  FriendsPanel,
} from "../components/all-friends";

/**
 * All Friends page (refactored).
 *
 * The page owns only state + wiring; every piece of UI lives in
 * `components/all-friends/` and every behavior in
 * `controllers/all-friends/`.
 */
const AllFriendsPage = () => {
  const navigate = useNavigate();
  const location = useLocation();

  // --- STATE (all from custom hooks) ---
  const {
    useUser: { user, setUser },
    useFriends: { friends, setFriends },
    useSearchQuery: { searchQuery, setSearchQuery },
  } = useAllFriendsStates();

  // --- CONTROLLERS ---
  const { handleBack } = useNavigation(navigate, location);

  const { handleDeleteFriend } = useDeleteFriend(user, setUser, setFriends);

  const { sortedFriends } = useFriendsList(friends, searchQuery);

  // --- EFFECTS (wired after the handlers they depend on) ---
  useScrollEffects();
  useLoadUser(setUser, setFriends);
  useSyncUser(user, setUser);
  usePollBalances(user, setFriends);

  // --- JSX ---
  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col relative font-sans selection:bg-indigo-500/30 pb-20 md:pb-0">
      {/* Background Texture (Consistent with Dashboard) */}
      <BackgroundEffects />

      <div className="relative z-10 flex flex-col h-full max-w-2xl mx-auto w-full p-4 sm:p-6">
        {/* --- Header --- */}
        <PageHeader handleBack={handleBack} />

        {/* --- Search & Add --- */}
        <SearchBar searchQuery={searchQuery} setSearchQuery={setSearchQuery} user={user} />

        {/* --- Friends List --- */}
        <FriendsPanel
          user={user}
          navigate={navigate}
          friends={friends}
          sortedFriends={sortedFriends}
          searchQuery={searchQuery}
          handleDeleteFriend={handleDeleteFriend}
        />
      </div>
    </div>
  );
};

export default AllFriendsPage;
