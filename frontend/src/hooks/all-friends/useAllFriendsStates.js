import { useState } from "react";

/**
 * States hook for the AllFriends page.
 *
 * Groups all state into sub-hooks so the page can destructure by group:
 *
 * useAllFriendsStates() ->
 *   {
 *     useUser:         { user, setUser },
 *     useFriends:      { friends, setFriends },
 *     useSearchQuery:  { searchQuery, setSearchQuery }
 *   }
 */

export const useUser = () => {
  const [user, setUser] = useState(null);

  return { user, setUser };
};

export const useFriends = () => {
  const [friends, setFriends] = useState([]);

  return { friends, setFriends };
};

export const useSearchQuery = () => {
  const [searchQuery, setSearchQuery] = useState("");

  return { searchQuery, setSearchQuery };
};

/**
 * Combined hook returning every state group for the AllFriends page.
 */
export const useAllFriendsStates = () => {
  // NOTE: local vars must NOT be named after the sub-hooks (useUser,
  // ...) — a local `const useUser = useUser()` shadows the module
  // export and throws a TDZ error when this function runs.
  const user = useUser();
  const friends = useFriends();
  const search = useSearchQuery();

  return {
    useUser: user,
    useFriends: friends,
    useSearchQuery: search,
  };
};

export default useAllFriendsStates;
