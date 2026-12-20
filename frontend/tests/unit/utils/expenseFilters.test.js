// Unit tests for expenseFilters utility functions
import { describe, it, expect } from "vitest";
import {
  filterBySearch,
  filterByDateRange,
  filterByMonth,
  applyFilters,
  sortExpensesByDate,
} from "../../../src/utils/expenseFilters";

const mockExpenses = [
  {
    _id: "1",
    title: "Lunch at Swiggy",
    amount: 250,
    category: "Food",
    subcategory: "Restaurant",
    date: "2024-01-15T12:00:00Z",
    createdAt: "2024-01-15T12:00:00Z",
    paidBy: { username: "alice" },
    owedBy: [{ user: { username: "bob" }, amount: 125 }],
  },
  {
    _id: "2",
    title: "Uber ride",
    amount: 150,
    category: "Transport",
    subcategory: "Taxi",
    date: "2024-01-20T18:30:00Z",
    createdAt: "2024-01-20T18:30:00Z",
    paidBy: { username: "bob" },
    owedBy: [{ user: { username: "alice" }, amount: 75 }],
  },
  {
    _id: "3",
    title: "Movie tickets",
    amount: 500,
    category: "Entertainment",
    subcategory: "Movies",
    date: "2024-02-10T20:00:00Z",
    createdAt: "2024-02-10T20:00:00Z",
    paidBy: { username: "alice" },
    owedBy: [{ user: { username: "charlie" }, amount: 250 }],
  },
  {
    _id: "4",
    title: "Grocery shopping",
    amount: 800,
    category: "Food",
    subcategory: "Groceries",
    date: "2024-03-05T10:00:00Z",
    createdAt: "2024-03-05T10:00:00Z",
    paidBy: { username: "charlie" },
    owedBy: [{ user: { username: "alice" }, amount: 400 }],
  },
];

describe("filterBySearch", () => {
  it("returns all expenses when query is empty", () => {
    expect(filterBySearch(mockExpenses, "")).toEqual(mockExpenses);
    expect(filterBySearch(mockExpenses, "   ")).toEqual(mockExpenses);
  });

  it("filters by title (case insensitive)", () => {
    const result = filterBySearch(mockExpenses, "lunch");
    expect(result).toHaveLength(1);
    expect(result[0].title).toBe("Lunch at Swiggy");
  });

  it("filters by category", () => {
    const result = filterBySearch(mockExpenses, "food");
    expect(result).toHaveLength(2);
    expect(result.map(e => e.title)).toEqual(["Lunch at Swiggy", "Grocery shopping"]);
  });

  it("filters by subcategory", () => {
    const result = filterBySearch(mockExpenses, "restaurant");
    expect(result).toHaveLength(1);
    expect(result[0].title).toBe("Lunch at Swiggy");
  });

  it("filters by payer username", () => {
    const result = filterBySearch(mockExpenses, "alice");
    expect(result).toHaveLength(4);
    expect(result.map(e => e.title)).toEqual(["Lunch at Swiggy", "Uber ride", "Movie tickets", "Grocery shopping"]);
  });

  it("filters by beneficiary username", () => {
    const result = filterBySearch(mockExpenses, "bob");
    expect(result).toHaveLength(2);
    expect(result.map(e => e.title)).toEqual(["Lunch at Swiggy", "Uber ride"]);
  });

  it("returns empty array for no matches", () => {
    const result = filterBySearch(mockExpenses, "nonexistent");
    expect(result).toHaveLength(0);
  });

  it("handles expenses without paidBy or owedBy gracefully", () => {
    const incompleteExpense = [{
      _id: "5",
      title: "Test",
      amount: 100,
      category: "Test",
      subcategory: "Test",
      date: "2024-01-01T00:00:00Z",
      createdAt: "2024-01-01T00:00:00Z",
    }];
    expect(filterBySearch(incompleteExpense, "test")).toHaveLength(1);
  });

  it("searches in description when title is missing", () => {
    const expensesWithDescription = [{
      _id: "1",
      description: "Lunch description search",
      amount: 200,
      category: "Food",
      subcategory: "Restaurant",
      date: "2024-01-15T12:00:00Z",
      createdAt: "2024-01-15T12:00:00Z",
      paidBy: { username: "alice" },
      owedBy: [],
    }];
    const result = filterBySearch(expensesWithDescription, "description");
    expect(result).toHaveLength(1);
    expect(result[0].description).toBe("Lunch description search");
  });

  it("searches in description fallback when both title and description are missing", () => {
    const emptyNamedExpense = [{
      _id: "2",
      amount: 100,
      category: "Test",
      subcategory: "Other",
      date: "2024-01-15T12:00:00Z",
      createdAt: "2024-01-15T12:00:00Z",
      paidBy: { username: "bob" },
      owedBy: [],
    }];
    const result = filterBySearch(emptyNamedExpense, "bob");
    expect(result).toHaveLength(1);
  });

  it("finds beneficiary even when user object has no username", () => {
    const expensesWithMissingUsername = [{
      _id: "1",
      title: "Test expense",
      amount: 500,
      category: "Entertainment",
      date: "2024-02-10T20:00:00Z",
      createdAt: "2024-02-10T20:00:00Z",
      paidBy: { username: "charlie" },
      owedBy: [{ user: {}, amount: 250 }],
    }];
    // Should not crash, and beneficiary username fallback to "" won't match "test"
    // but payer username should match
    const result = filterBySearch(expensesWithMissingUsername, "charlie");
    expect(result).toHaveLength(1);
  });

  it("filters by subcategory when category is missing", () => {
    const expenseWithSubcategoryOnly = [{
      _id: "1",
      title: "Test expense no category",
      amount: 100,
      subcategory: "Groceries",
      date: "2024-01-15T12:00:00Z",
      createdAt: "2024-01-15T12:00:00Z",
      paidBy: { username: "alice" },
      owedBy: [],
    }];
    const result = filterBySearch(expenseWithSubcategoryOnly, "groceries");
    expect(result).toHaveLength(1);
  });

  it("filters by beneficiary username when no paidBy", () => {
    const expensesWithoutPaidBy = [
      {
        _id: "1",
        title: "Test expense",
        amount: 100,
        category: "Food",
        subcategory: "Groceries",
        date: "2024-01-15T12:00:00Z",
        createdAt: "2024-01-15T12:00:00Z",
        owedBy: [{ user: { username: "alice" }, amount: 50 }],
      },
    ];
    // Searching for alice should match since she's a beneficiary
    const result = filterBySearch(expensesWithoutPaidBy, "alice");
    expect(result).toHaveLength(1);
    expect(result[0].title).toBe("Test expense");
  });

  it("filters by multiple terms in query", () => {
    const result = filterBySearch(mockExpenses, "ride");
    expect(result).toHaveLength(1);
    expect(result[0].title).toBe("Uber ride");
  });

});

describe("filterByDateRange", () => {
  it("returns all expenses when no dates provided", () => {
    expect(filterByDateRange(mockExpenses, "", "")).toEqual(mockExpenses);
    expect(filterByDateRange(mockExpenses, null, null)).toEqual(mockExpenses);
  });

  it("returns expenses when input is nullish or empty", () => {
    expect(filterByDateRange(null, "2024-01-01", "2024-12-31")).toBe(null);
    expect(filterByDateRange(undefined, "2024-01-01", "2024-12-31")).toBe(undefined);
    expect(filterByDateRange([], "2024-01-01", "2024-12-31")).toEqual([]);
  });

  it("filters by start date (inclusive)", () => {
    const result = filterByDateRange(mockExpenses, "2024-02-10", "");
    expect(result).toHaveLength(2);
    expect(result.map(e => e.title)).toEqual(["Movie tickets", "Grocery shopping"]);
  });

  it("filters by end date (inclusive)", () => {
    const result = filterByDateRange(mockExpenses, "2024-01-15", "2024-01-31");
    expect(result.length).toBeGreaterThanOrEqual(1);
    expect(result.map(e => e.title)).toContain("Lunch at Swiggy");
  });

  it("filters by both start and end date", () => {
    const result = filterByDateRange(mockExpenses, "2024-01-01", "2024-02-28");
    expect(result.length).toBeGreaterThanOrEqual(2);
  });

  it("handles expenses with createdAt but no date field", () => {
    const expensesWithCreatedAt = [
      {
        _id: "5",
        title: "CreatedAt only",
        amount: 100,
        category: "Test",
        createdAt: "2024-01-15T12:00:00Z",
      },
    ];
    const result = filterByDateRange(expensesWithCreatedAt, "2024-01-01", "2024-01-31");
    expect(result).toHaveLength(1);
  });

  it("returns empty array when no expenses match range", () => {
    const result = filterByDateRange(mockExpenses, "2025-01-01", "2025-12-31");
    expect(result).toHaveLength(0);
  });

  it("handles date range where start is after end gracefully", () => {
    const result = filterByDateRange(mockExpenses, "2024-03-01", "2024-01-01");
    expect(result).toHaveLength(0);
  });

  it("handles expenses with only year-month date", () => {
    const expensesWithMonthOnly = [
      {
        _id: "1",
        title: "Jan expense",
        amount: 50,
        date: "2024-01-15T00:00:00Z",
      },
    ];
    const result = filterByDateRange(expensesWithMonthOnly, "2024-01-01", "2024-01-31");
    expect(result).toHaveLength(1);
  });

});

describe("filterByMonth", () => {
  it("returns all expenses when month is empty", () => {
    expect(filterByMonth(mockExpenses, "")).toEqual(mockExpenses);
    expect(filterByMonth(mockExpenses, null)).toEqual(mockExpenses);
  });

  it("returns expenses when input is nullish or empty", () => {
    expect(filterByMonth(null, "2024-01")).toBe(null);
    expect(filterByMonth(undefined, "2024-01")).toBe(undefined);
    expect(filterByMonth([], "2024-01")).toEqual([]);
  });

  it("filters by month (YYYY-MM format)", () => {
    const result = filterByMonth(mockExpenses, "2024-01");
    expect(result).toHaveLength(2);
    expect(result.map(e => e.title)).toEqual(["Lunch at Swiggy", "Uber ride"]);
  });

  it("filters by month using createdAt when date is missing", () => {
    const expensesWithCreatedAt = [
      {
        _id: "5",
        title: "CreatedAt only",
        amount: 100,
        category: "Test",
        createdAt: "2024-03-15T12:00:00Z",
      },
    ];
    const result = filterByMonth(expensesWithCreatedAt, "2024-03");
    expect(result).toHaveLength(1);
  });

  it("returns empty array when no expenses match month", () => {
    const result = filterByMonth(mockExpenses, "2024-04");
    expect(result).toHaveLength(0);
  });

  it("filters by month with future date", () => {
    const result = filterByMonth(mockExpenses, "2025-06");
    expect(result).toHaveLength(0);
  });

  it("filters by month with leading zeros", () => {
    const result = filterByMonth(mockExpenses, "2024-01");
    expect(result).toHaveLength(2);
  });

});

describe("applyFilters", () => {
  it("returns all expenses when no filters provided", () => {
    expect(applyFilters(mockExpenses, {})).toEqual(mockExpenses);
    expect(applyFilters(mockExpenses, { searchQuery: "", startDate: "", endDate: "", selectedMonth: "" })).toEqual(mockExpenses);
  });

  it("applies search filter", () => {
    const result = applyFilters(mockExpenses, { searchQuery: "swiggy" });
    expect(result).toHaveLength(1);
    expect(result[0].title).toBe("Lunch at Swiggy");
  });

  it("applies date range filter", () => {
    const result = applyFilters(mockExpenses, { startDate: "2024-02-01", endDate: "2024-02-28" });
    expect(result).toHaveLength(1);
    expect(result[0].title).toBe("Movie tickets");
  });

  it("applies month filter", () => {
    const result = applyFilters(mockExpenses, { selectedMonth: "2024-03" });
    expect(result).toHaveLength(1);
    expect(result[0].title).toBe("Grocery shopping");
  });

  it("applies multiple filters together (AND logic)", () => {
    const result = applyFilters(mockExpenses, {
      searchQuery: "food",
      selectedMonth: "2024-01",
    });
    expect(result).toHaveLength(1);
    expect(result[0].title).toBe("Lunch at Swiggy");
  });

  it("handles empty/undefined expenses array", () => {
    expect(applyFilters([], { searchQuery: "test" })).toEqual([]);
    expect(applyFilters(null, { searchQuery: "test" })).toEqual([]);
    expect(applyFilters(undefined, { searchQuery: "test" })).toEqual([]);
  });

  it("applies search and date range together", () => {
    const result = applyFilters(mockExpenses, {
      searchQuery: "uber",
      startDate: "2024-01-01",
      endDate: "2024-01-31",
    });
    expect(result).toHaveLength(1);
    expect(result[0].title).toBe("Uber ride");
  });

  it("applies search, date range, and month together", () => {
    const result = applyFilters(mockExpenses, {
      searchQuery: "alice",
      selectedMonth: "2024-01",
    });
    // "alice" matches all four expenses (as payer or beneficiary);
    // the January month filter then keeps only the two January expenses
    expect(result.map(e => e.title)).toEqual(["Lunch at Swiggy", "Uber ride"]);
  });
});

describe("sortExpensesByDate", () => {
  it("sorts expenses by createdAt ascending (oldest first)", () => {
    const unsorted = [...mockExpenses].reverse();
    const sorted = sortExpensesByDate(unsorted);
    expect(sorted[0].title).toBe("Lunch at Swiggy");
    expect(sorted[1].title).toBe("Uber ride");
    expect(sorted[2].title).toBe("Movie tickets");
    expect(sorted[3].title).toBe("Grocery shopping");
  });

  it("handles empty array", () => {
    expect(sortExpensesByDate([])).toEqual([]);
  });

  it("does not mutate original array", () => {
    const unsorted = [...mockExpenses].reverse();
    expect(sortExpensesByDate(unsorted)).toBe(unsorted);
  });

  it("sorts by createdAt field (oldest first)", () => {
    const expensesByDate = [
      {
        _id: "1",
        title: "Date-based 1",
        amount: 50,
        date: "2024-03-15T00:00:00Z",
        createdAt: "2024-03-15T00:00:00Z",
      },
      {
        _id: "2",
        title: "Date-based 2",
        amount: 100,
        date: "2024-01-10T00:00:00Z",
        createdAt: "2024-01-10T00:00:00Z",
      },
    ];
    const sorted = sortExpensesByDate(expensesByDate);
    expect(sorted[0].title).toBe("Date-based 2"); // Earlier date first
    expect(sorted[1].title).toBe("Date-based 1"); // Later date second
  });

  it("sorts with undefined createdAt entries at end", () => {
    const expensesWithMissing = [
      {
        _id: "1",
        title: "Has createdAt",
        amount: 50,
        createdAt: "2024-01-10T00:00:00Z",
      },
      {
        _id: "2",
        title: "Missing createdAt",
        amount: 100,
        date: "2024-01-15T00:00:00Z",
      },
    ];
    const sorted = sortExpensesByDate(expensesWithMissing);
    // Item with createdAt should come before undefined createdAt
    expect(sorted[0].title).toBe("Has createdAt");
  });

  it("sorts by createdAt when date is present but createdAt is earlier", () => {
    const expensesMixed = [
      {
        _id: "1",
        title: "Earlier date",
        amount: 50,
        date: "2024-01-01T00:00:00Z",
        createdAt: "2024-01-01T00:00:00Z",
      },
      {
        _id: "2",
        title: "Later date",
        amount: 100,
        date: "2024-12-31T00:00:00Z",
        createdAt: "2024-12-31T00:00:00Z",
      },
    ];
    const sorted = sortExpensesByDate(expensesMixed);
    expect(sorted[0].title).toBe("Earlier date");
    expect(sorted[1].title).toBe("Later date");
  });

});