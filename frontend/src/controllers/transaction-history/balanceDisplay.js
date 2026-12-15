/**
 * Balance display formatter controller.
 *
 * useGetBalanceDisplay(friendName)
 *   - getBalanceDisplay(bal): formats a net balance for display (amount,
 *     label and color class), using the friend's username in the label.
 */

export const useGetBalanceDisplay = (friendName) => {
  const getBalanceDisplay = (bal) => {
    const isZero = Math.abs(bal) < 0.01;
    if (isZero) {
      return {
        formatted: "₹0.00",
        label: "All settled up",
        colorClass: "text-emerald-400",
      };
    }

    const isPositive = bal > 0;
    return {
      formatted: `${isPositive ? "+" : "-"}₹${Math.abs(bal).toFixed(2)}`,
      label: isPositive
        ? `${friendName?.username || "Friend"} owes you`
        : `You owe ${friendName?.username || "Friend"}`,
      colorClass: isPositive ? "text-emerald-400" : "text-rose-400",
    };
  };

  return { getBalanceDisplay };
};
