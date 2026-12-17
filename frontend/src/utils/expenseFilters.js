/**
 * Utility functions for filtering expenses/transactions
 * Reusable across different pages (TransactionHistory, TripDetails, etc.)
 */

/**
 * Filter expenses by search query
 * Searches in: title, description, category, subcategory, and paidBy username
 * @param {Array} expenses - Array of expense objects
 * @param {string} query - Search query (case-insensitive)
 * @returns {Array} Filtered expenses
 */
export const filterBySearch = (expenses, query) => {
  if (!query || !query.trim()) return expenses;

  const trimmedQuery = query.trim().toLowerCase();

  return expenses.filter(expense => {
    // Search in title/description
    const title = String(expense.title || expense.description || "").toLowerCase();

    // Search in category/subcategory
    const category = String(expense.category || "").toLowerCase();
    const subcategory = String(expense.subcategory || "").toLowerCase();

    // Search in payer's username
    const paidByUsername = expense.paidBy?.username?.toLowerCase() || "";

    // Search in beneficiary usernames
    const beneficiaryUsernames = (expense.owedBy || [])
      .map(o => o.user?.username?.toLowerCase() || "")
      .join(" ");

    return (
      title.includes(trimmedQuery) ||
      category.includes(trimmedQuery) ||
      subcategory.includes(trimmedQuery) ||
      paidByUsername.includes(trimmedQuery) ||
      beneficiaryUsernames.includes(trimmedQuery)
    );
  });
};

/**
 * Filter expenses by date range
 * @param {Array} expenses - Array of expense objects
 * @param {string} startDate - Start date (YYYY-MM-DD format)
 * @param {string} endDate - End date (YYYY-MM-DD format)
 * @returns {Array} Filtered expenses
 */
export const filterByDateRange = (expenses, startDate, endDate) => {
  if (!expenses || !expenses.length) return expenses;

  return expenses.filter(expense => {
    const expenseDate = new Date(expense.date || expense.createdAt);

    if (startDate) {
      const start = new Date(startDate);
      start.setHours(0, 0, 0, 0);
      if (expenseDate < start) return false;
    }

    if (endDate) {
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      if (expenseDate > end) return false;
    }

    return true;
  });
};

/**
 * Filter expenses by month (YYYY-MM format)
 * @param {Array} expenses - Array of expense objects
 * @param {string} month - Month in YYYY-MM format
 * @returns {Array} Filtered expenses
 */
export const filterByMonth = (expenses, month) => {
  if (!expenses || !expenses.length || !month) return expenses;

  return expenses.filter(expense => {
    const expenseDate = new Date(expense.date || expense.createdAt);
    const expenseMonth = expenseDate.toISOString().slice(0, 7);
    return expenseMonth === month;
  });
};

/**
 * Apply multiple filters to expenses
 * @param {Array} expenses - Array of expense objects
 * @param {Object} filters - Filter options
 * @param {string} filters.searchQuery - Search query
 * @param {string} filters.startDate - Start date (YYYY-MM-DD)
 * @param {string} filters.endDate - End date (YYYY-MM-DD)
 * @param {string} filters.selectedMonth - Selected month (YYYY-MM format)
 * @returns {Array} Filtered expenses
 */
export const applyFilters = (expenses, filters = {}) => {
  let filtered = [...(expenses || [])];

  const { searchQuery, startDate, endDate, selectedMonth } = filters;

  if (searchQuery) {
    filtered = filterBySearch(filtered, searchQuery);
  }

  if (startDate || endDate) {
    filtered = filterByDateRange(filtered, startDate, endDate);
  }

  if (selectedMonth) {
    filtered = filterByMonth(filtered, selectedMonth);
  }

  return filtered;
};

/**
 * Sort expenses by date (oldest first for chat display)
 * @param {Array} expenses - Array of expense objects
 * @returns {Array} Sorted expenses
 */
export const sortExpensesByDate = (expenses) => {
  return expenses.sort((a, b) =>
    new Date(a.createdAt) - new Date(b.createdAt)
  );
};