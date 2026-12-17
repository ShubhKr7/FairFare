import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import DatePicker from "../DatePicker";
import MonthPicker from "../MonthPicker";
import { motion, AnimatePresence } from "framer-motion";
import PropTypes from "prop-types";

/**
 * Expense filter component for Transaction History page
 * Provides search, date range, and month filtering
 */
const ExpenseFilters = forwardRef(({
  searchQuery = "",
  startDate = "",
  endDate = "",
  selectedMonth = "",
  onApply,
  onClearAll,
}, ref) => {
  useImperativeHandle(ref, () => ({
    open: openFilters,
    close: closeFilters,
  }));

  const [isOpen, setIsOpen] = useState(false);
  const [draftSearchQuery, setDraftSearchQuery] = useState("");
  const [draftStartDate, setDraftStartDate] = useState("");
  const [draftEndDate, setDraftEndDate] = useState("");
  const [draftSelectedMonth, setDraftSelectedMonth] = useState("");
  const filterDialogRef = useRef(null);

  const hasActiveFilters = Boolean(
    searchQuery?.trim() ||
    startDate ||
    endDate ||
    selectedMonth
  );

  const syncDraftValues = () => {
    setDraftSearchQuery(searchQuery);
    setDraftStartDate(startDate);
    setDraftEndDate(endDate);
    setDraftSelectedMonth(selectedMonth);
  };

  // Sync draft values when props change (in addition to when opening)
  useEffect(() => {
    if (isOpen) {
      syncDraftValues();
    }
  }, [searchQuery, startDate, endDate, selectedMonth, isOpen]);

  const openFilters = () => {
    setIsOpen(true);
  };

  const closeFilters = () => {
    setIsOpen(false);
  };

  const clearAllFilters = () => {
    setDraftSearchQuery("");
    setDraftStartDate("");
    setDraftEndDate("");
    setDraftSelectedMonth("");
    if (onClearAll) onClearAll();
    closeFilters();
  };

  const applyFiltersHandler = () => {
    if (onApply) {
      onApply({
        searchQuery: draftSearchQuery,
        startDate: draftStartDate,
        endDate: draftEndDate,
        selectedMonth: draftSelectedMonth,
      });
    }
    closeFilters();
  };

  useEffect(() => {
    if (!isOpen) return;
    filterDialogRef.current?.focus();

    const handleKeyDown = (event) => {
      if (event.key === "Escape") closeFilters();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  // Reset dates when month is selected
  useEffect(() => {
    if (draftSelectedMonth) {
      setDraftStartDate("");
      setDraftEndDate("");
    }
  }, [draftSelectedMonth]);

  // Reset month when dates are changed
  useEffect(() => {
    if (draftStartDate || draftEndDate) {
      setDraftSelectedMonth("");
    }
  }, [draftStartDate, draftEndDate]);

  return (
    <div className="relative">
      {/* Filter Trigger Button */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
            onClick={closeFilters}
          >
            <motion.div
              ref={filterDialogRef}
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              className="w-full max-w-lg mx-4 rounded-2xl border border-white/10 bg-zinc-900 p-4 shadow-2xl shadow-black/60"
              role="dialog"
              aria-label="Expense filters"
              tabIndex={-1}
              onClick={(event) => event.stopPropagation()}
            >
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-sm font-bold text-white">Filter expenses</h3>
                <button
                  type="button"
                  onClick={closeFilters}
                  className="rounded-full p-1 text-zinc-500 hover:bg-white/10 hover:text-white"
                  aria-label="Close filters"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Search Input */}
              <div className="relative mb-4">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500 pointer-events-none" />
                <input
                  type="text"
                  value={draftSearchQuery}
                  onChange={(e) => setDraftSearchQuery(e.target.value)}
                  placeholder="Search by title, category, or username..."
                  className="w-full rounded-xl border border-white/10 bg-zinc-950/60 py-2.5 pl-10 pr-4 text-sm text-zinc-100 placeholder-zinc-500 focus:border-indigo-500/50 focus:outline-none"
                />
                {draftSearchQuery && (
                  <button
                    type="button"
                    onClick={() => setDraftSearchQuery("")}
                    className="absolute right-2.5 rounded-full p-1 text-zinc-400 hover:bg-zinc-800 hover:text-white"
                    aria-label="Clear search"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>

              {/* Date Range Selection */}
              <div className="grid gap-3 sm:grid-cols-2">
                <DatePicker
                  value={draftStartDate}
                  onChange={(value) => {
                    setDraftStartDate(value);
                    if (draftEndDate && value && new Date(draftEndDate) < new Date(value)) {
                      setDraftEndDate("");
                    }
                  }}
                  label="From"
                  placeholder="Start date"
                  buttonClassName="bg-zinc-950/60 border"
                />
                <DatePicker
                  value={draftEndDate}
                  onChange={(value) => setDraftEndDate(value)}
                  label="To"
                  placeholder="End date"
                  buttonClassName="bg-zinc-950/60 border"
                />
              </div>

              {/* Month Picker */}
              <div className="mt-3">
                <MonthPicker
                  value={draftSelectedMonth}
                  onChange={(value) => setDraftSelectedMonth(value)}
                />
              </div>

              {/* Action Buttons */}
              <div className="mt-4 flex justify-between gap-2 border-t border-white/10 pt-3">
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="rounded-lg px-3 py-2 text-xs font-medium text-zinc-400 hover:bg-zinc-800 hover:text-white"
                >
                  Clear all
                </button>
                <button
                  type="button"
                  onClick={applyFiltersHandler}
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-500"
                >
                  Apply Filters
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
});

ExpenseFilters.displayName = "ExpenseFilters";

ExpenseFilters.propTypes = {
  searchQuery: PropTypes.string,
  startDate: PropTypes.string,
  endDate: PropTypes.string,
  selectedMonth: PropTypes.string,
  onApply: PropTypes.func.isRequired,
  onClearAll: PropTypes.func,
};

ExpenseFilters.defaultProps = {
  searchQuery: "",
  startDate: "",
  endDate: "",
  selectedMonth: "",
  onClearAll: () => {},
};

export default ExpenseFilters;