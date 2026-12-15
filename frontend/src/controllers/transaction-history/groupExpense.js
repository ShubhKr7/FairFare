import { toast } from "react-hot-toast";

/**
 * Group expense navigation controllers.
 *
 * useHandleEditGroupExpense(navigate, friendId)
 *   - handleEditGroupExpense: (tx) => navigate to the expense edit page,
 *     returning to this chat context after the edit.
 *
 * useHandleDeleteGroupExpense(navigate)
 *   - handleDeleteGroupExpense: (tx) => navigate to the trip details page
 *     with the expense highlighted.
 */

export const useHandleEditGroupExpense = (navigate, friendId) => {
  const handleEditGroupExpense = (tx) => {
    navigate("/expense/edit", {
      state: {
        originalExpense: {
          _id: tx._id,
        },
        returnToChatFriendId: friendId,
      },
    });
  };
  return { handleEditGroupExpense };
};

export const useHandleDeleteGroupExpense = (navigate) => {
  const handleDeleteGroupExpense = (tx) => {
    const groupId =
      tx.group?._id ||
      (typeof tx.group === "string" ? tx.group : null) ||
      tx.groupId;
    if (groupId) {
      navigate(`/tripDetails/${groupId}#${tx._id}`, {
        state: { highlightExpenseId: tx._id },
      });
    } else {
      toast.error("Group details not found for this expense.");
    }
  };
  return { handleDeleteGroupExpense };
};
