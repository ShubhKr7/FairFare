import { useState, useCallback } from "react";

/**
 * Custom hook for expense filtering functionality
 * Manages filter state and provides handlers for the ExpenseFilters component
 */
export const useExpenseFilters = () => {
  const [activeFilters, setActiveFilters] = useState({
    searchQuery: "",
    startDate: "",
    endDate: "",
    selectedMonth: ""
  });

  const handleApplyFilters = useCallback((filters) => {
    setActiveFilters(filters);
  }, []);

  const handleClearAllFilters = useCallback(() => {
    setActiveFilters({
      searchQuery: "",
      startDate: "",
      endDate: "",
      selectedMonth: ""
    });
  }, []);

  const hasActiveFilters = Boolean(
    activeFilters.searchQuery?.trim() ||
    activeFilters.startDate ||
    activeFilters.endDate ||
    activeFilters.selectedMonth
  );

  return {
    activeFilters,
    setActiveFilters,
    handleApplyFilters,
    handleClearAllFilters,
    hasActiveFilters
  };
};