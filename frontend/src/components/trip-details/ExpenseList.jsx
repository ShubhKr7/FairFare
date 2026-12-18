import React from "react";
import ExpenseCard from "../expenseCard";

/**
 * Renders the loading state for expenses.
 */
const ExpensesLoading = () => {
  return (
    <div className="flex justify-center py-12">
      <div className="w-6 h-6 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
    </div>
  );
};

/**
 * Renders empty state when no expenses match filters.
 */
const ExpensesEmptyState = ({ searchQuery, startDate, endDate, selectedMonth, selectedMembers, onClearFilters }) => {
  const hasActiveFilters = Boolean(
    searchQuery?.trim() ||
    startDate ||
    endDate ||
    selectedMonth ||
    selectedMembers.length > 0
  );

  return (
    <div className="h-56 flex flex-col items-center justify-center border-2 border-dashed border-zinc-800/80 rounded-2xl bg-zinc-900/20 text-center p-6">
      <svg className="w-8 h-8 text-zinc-600 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 21l-4.35-4.35m-.85 1.65A7.5 7.5 0 1110.5 3a7.5 7.5 0 017.5 7.5" />
      </svg>
      <h3 className="text-base font-semibold text-zinc-300">No matching expenses</h3>
      <p className="text-xs text-zinc-500 mt-1 max-w-xs">
        {hasActiveFilters
          ? "No expenses match the selected filters."
          : `No expenses found. Add your first expense to populate the log.`}
      </p>
      {hasActiveFilters && (
        <button
          onClick={onClearFilters}
          className="mt-3 px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs font-medium text-zinc-300 border border-white/5 transition-colors"
        >
          Clear Filters
        </button>
      )}
    </div>
  );
};

/**
 * Renders empty state for completely empty mission log.
 */
const ExpensesLogEmpty = () => {
  return (
    <div className="h-64 flex flex-col items-center justify-center border-2 border-dashed border-zinc-800 rounded-3xl bg-zinc-900/20 text-center p-8">
      <div className="w-16 h-16 bg-zinc-800/50 rounded-full flex items-center justify-center mb-4 text-zinc-600">
        <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.5}
            d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01"
          />
        </svg>
      </div>
      <h3 className="text-lg font-bold text-zinc-300">Log Empty</h3>
      <p className="text-sm text-zinc-500 mt-2 max-w-xs mx-auto">
        Start recording your expenses to populate the mission log.
      </p>
    </div>
  );
};

/**
 * Renders the expense list with loading, empty states, and expense cards.
 */
const ExpenseList = ({
  loadingExpenses,
  hasActiveFilters,
  filteredExpenses,
  expenses,
  searchQuery,
  startDate,
  endDate,
  selectedMonth,
  selectedMembers,
  onClearFilters,
  onDeleteExpense,
}) => {
  return (
    <>
      {loadingExpenses && <ExpensesLoading />}

      <div className="space-y-4 min-h-[300px]">
        {expenses.length === 0 && !hasActiveFilters ? (
          <ExpensesLogEmpty />
        ) : filteredExpenses.length === 0 ? (
          <ExpensesEmptyState
            searchQuery={searchQuery}
            startDate={startDate}
            endDate={endDate}
            selectedMonth={selectedMonth}
            selectedMembers={selectedMembers}
            onClearFilters={onClearFilters}
          />
        ) : (
          filteredExpenses.map((expense, idx) => (
            <ExpenseCard
              key={expense._id || idx}
              id={`expense-card-${expense._id}`}
              _id={expense._id}
              title={expense.title}
              category={expense.category}
              subcategory={expense.subcategory}
              time={expense.date || expense.createdAt}
              description={""}
              amount={expense.amount}
              iconColor={"bg-indigo-500"}
              paidBy={expense.paidBy}
              beneficiaries={expense.owedBy}
              onDelete={onDeleteExpense}
              isPersonal={false}
              imageUrl={expense.imageUrl}
              isTrip={true}
            />
          ))
        )}
      </div>
    </>
  );
};

export default ExpenseList;
export { ExpensesLoading, ExpensesEmptyState, ExpensesLogEmpty };