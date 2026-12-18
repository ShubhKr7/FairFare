import { useCallback, useEffect, useMemo } from "react";
import { formatDateForPicker } from "../../utils/dateUtils";
import toast from "react-hot-toast";
import api from "../../utils/api";

const API_BASE = import.meta.env.VITE_API_BASE_URL;

/**
 * Load expenses controller with pagination and filtering.
 */
export const useLoadExpenses = (
  tripId,
  debouncedSearch,
  selectedMembers,
  startDate,
  endDate,
  selectedMonth,
  hasMoreRef,
  isFetchingRef,
  expensesRequestRef,
  cursorRef,
  setExpenses,
  setLoadingExpenses
) => {
  const loadExpenses = useCallback(
    async (reset = false) => {
      if (isFetchingRef.current && !reset) return;
      if (!reset && !hasMoreRef.current) return;

      const requestId = ++expensesRequestRef.current;
      isFetchingRef.current = true;
      setLoadingExpenses(true);

      try {
        const currentCursor = reset ? null : cursorRef.current;
        const params = { limit: 20 };
        if (currentCursor) {
          params.cursor = currentCursor;
        }

        if (debouncedSearch) {
          params.search = debouncedSearch;
        }

        if (selectedMembers.length > 0) {
          params.participants = selectedMembers.join(",");
        }

        const monthRange = selectedMonth
          ? {
              startDate: `${selectedMonth}-01`,
              endDate: formatDateForPicker(
                new Date(
                  Number(selectedMonth.slice(0, 4)),
                  Number(selectedMonth.slice(5, 7)),
                  0
                )
              ),
            }
          : null;
        if (monthRange?.startDate || startDate) {
          params.startDate = monthRange?.startDate || startDate;
        }
        if (monthRange?.endDate || endDate) {
          params.endDate = monthRange?.endDate || endDate;
        }
        if (monthRange || startDate || endDate) {
          params.timezoneOffset = new Date().getTimezoneOffset();
        }

        const res = await api.get(`${API_BASE}/group/${tripId}/expenses`, {
          params,
        });

        if (requestId !== expensesRequestRef.current) return;

        const newExpenses = res.data.expenses || [];
        const nextCursor = res.data.nextCursor;
        const hasNext = Boolean(nextCursor);

        cursorRef.current = nextCursor;
        hasMoreRef.current = hasNext;

        setExpenses((prev) => {
          if (reset) {
            return newExpenses;
          }
          const existingIds = new Set(prev.map((e) => e._id));
          const filteredNew = newExpenses.filter((e) => !existingIds.has(e._id));
          return [...prev, ...filteredNew];
        });
      } catch (err) {
        if (requestId === expensesRequestRef.current) {
          toast.error("Failed to load expenses");
        }
      } finally {
        if (requestId === expensesRequestRef.current) {
          isFetchingRef.current = false;
          setLoadingExpenses(false);
        }
      }
    },
    [
      tripId,
      selectedMembers,
      debouncedSearch,
      startDate,
      endDate,
      selectedMonth,
      hasMoreRef,
      isFetchingRef,
      expensesRequestRef,
      cursorRef,
      setExpenses,
      setLoadingExpenses,
    ]
  );

  return { loadExpenses };
};

/**
 * Infinite scroll trigger via IntersectionObserver.
 */
export const useInfiniteScroll = (
  loaderRef,
  hasMoreRef,
  isFetchingRef,
  loadExpenses
) => {
  useEffect(() => {
    const el = loaderRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (
          entries[0].isIntersecting &&
          hasMoreRef.current &&
          !isFetchingRef.current
        ) {
          loadExpenses(false);
        }
      },
      { threshold: 0.1 }
    );

    observer.observe(el);

    return () => {
      observer.disconnect();
    };
  }, [loaderRef, hasMoreRef, isFetchingRef, loadExpenses]);
};

/**
 * Reset and refetch expenses.
 */
export const useResetExpenses = (
  hasMoreRef,
  isFetchingRef,
  cursorRef,
  loadExpenses
) => {
  const resetExpenses = useCallback(() => {
    cursorRef.current = null;
    hasMoreRef.current = true;
    loadExpenses(true);
  }, [hasMoreRef, isFetchingRef, cursorRef, loadExpenses]);

  return { resetExpenses };
};

/**
 * Filter expenses by search query.
 */
export const useExpenseFilter = (expenses, debouncedSearch) => {
  const filteredExpenses = useMemo(() => {
    const trimmedSearch = debouncedSearch.trim().toLowerCase();
    return expenses
      .filter((expense) => {
        if (!trimmedSearch) return true;
        const title = String(expense.title || "").toLowerCase();
        const category = String(expense.category || "").toLowerCase();
        const subcategory = String(expense.subcategory || "").toLowerCase();
        return (
          title.includes(trimmedSearch) ||
          category.includes(trimmedSearch) ||
          subcategory.includes(trimmedSearch)
        );
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [expenses, debouncedSearch]);

  return { filteredExpenses };
};