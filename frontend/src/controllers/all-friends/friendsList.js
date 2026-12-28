/**
 * Derived-data controller for the AllFriends page.
 *
 * useFriendsList(friends, searchQuery) -> { sortedFriends }
 *   - Filters friends by the search query and sorts non-zero balances
 *     descending first, then zero-balance friends alphabetically.
 */
export const useFriendsList = (friends, searchQuery) => {
  const filteredFriends = friends.filter((f) =>
    f.friend?.username?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const sortedFriends = [
    ...filteredFriends
      .filter((f) => f.balance !== 0)
      .sort((a, b) => b.balance - a.balance),
    ...filteredFriends
      .filter((f) => f.balance === 0)
      .sort((a, b) =>
        (a.friend?.username || "").localeCompare(b.friend?.username || "")
      ),
  ];

  return { sortedFriends };
};
