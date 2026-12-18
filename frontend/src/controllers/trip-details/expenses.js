import { useCallback } from "react";
import toast from "react-hot-toast";

/**
 * Handle expense deletion controller.
 */
export const useHandleDeleteExpense = (expenses, setExpenses, fetchMeta) => {
  const handleDeleteExpense = useCallback(
    (deletedExpenseId) => {
      setExpenses((prev) => prev.filter((exp) => exp._id !== deletedExpenseId));
      fetchMeta(true);
    },
    [setExpenses, fetchMeta]
  );

  return { handleDeleteExpense };
};

/**
 * Handle filter application.
 */
export const useHandleApplyFilters = (
  setSearchQuery,
  setSelectedMembers,
  setStartDate,
  setEndDate,
  setSelectedMonth
) => {
  const handleApplyFilters = ({
    searchQuery: nextSearchQuery,
    selectedMembers: nextMembers,
    startDate: nextStartDate,
    endDate: nextEndDate,
    selectedMonth: nextMonth,
  }) => {
    setSearchQuery(nextSearchQuery);
    setSelectedMembers(nextMembers);
    setStartDate(nextStartDate);
    setEndDate(nextEndDate);
    setSelectedMonth(nextMonth);
  };

  return { handleApplyFilters };
};

/**
 * Handle clearing all filters.
 */
export const useHandleClearAllFilters = (
  setSearchQuery,
  setSelectedMembers,
  setStartDate,
  setEndDate,
  setSelectedMonth
) => {
  const handleClearAllFilters = () => {
    setSearchQuery("");
    setSelectedMembers([]);
    setStartDate("");
    setEndDate("");
    setSelectedMonth("");
  };

  return { handleClearAllFilters };
};