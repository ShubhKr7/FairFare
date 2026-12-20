// =============================================================================
// frontend/tests/unit/components/transaction-history/DeleteModal.test.jsx
// Unit tests for the DeleteModal component
// =============================================================================

// @vitest-environment jsdom

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import React from "react";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { DeleteModal } from "../../../../src/components/transaction-history/DeleteModal";

describe("DeleteModal component", () => {
  const handleDeleteExpense = vi.fn();
  const setDeleteConfirm = vi.fn();

  const getBalanceDisplay = (balance) => ({
    colorClass: balance >= 0 ? "text-emerald-400" : "text-rose-400",
    formatted: `${balance >= 0 ? "+" : "-"}₹${Math.abs(balance).toFixed(2)}`,
    label: balance >= 0 ? "to collect" : "to pay",
  });

  const renderModal = (overrides = {}) =>
    render(
      <DeleteModal
        deleteConfirm={null}
        loading={false}
        handleDeleteExpense={handleDeleteExpense}
        setDeleteConfirm={setDeleteConfirm}
        getBalanceDisplay={getBalanceDisplay}
        netBalance={0}
        friendName={undefined}
        friendId="friend1"
        userId="user1"
        {...overrides}
      />
    );

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it("renders nothing when deleteConfirm is null", () => {
    renderModal({ deleteConfirm: null });
    expect(screen.queryByText("Delete Transaction?")).toBeNull();
  });

  describe("when the user paid the expense (isDeletePayerUser)", () => {
    it("shows 'You Paid' badge and uses the owed entry amount for the projection", () => {
      renderModal({
        deleteConfirm: {
          _id: "tx1",
          title: "Lunch",
          paidBy: { _id: "user1" },
          owedBy: [{ user: { _id: "friend1" }, amount: 50 }],
          amount: 100,
        },
        netBalance: 200,
      });
      expect(screen.getByText("You Paid")).toBeInTheDocument();
      expect(screen.getByText("₹50.00")).toBeInTheDocument();
      // projected = 200 - 50 = 150 (rendered twice: New Balance card + impact note)
      expect(screen.getAllByText("+₹150.00")).toHaveLength(2);
    });

    it("falls back to deleteConfirm.amount when no owed entry matches", () => {
      renderModal({
        deleteConfirm: {
          _id: "tx2",
          title: "Dinner",
          paidBy: { _id: "user1" },
          owedBy: [{ user: { _id: "someone-else" }, amount: 50 }],
          amount: 80,
        },
        netBalance: 100,
      });
      expect(screen.getByText("₹80.00")).toBeInTheDocument();
      // projected = 100 - 80 = 20 (rendered twice: New Balance card + impact note)
      expect(screen.getAllByText("+₹20.00")).toHaveLength(2);
    });

    it("falls back to 0 when there is no owed entry and no amount", () => {
      renderModal({
        deleteConfirm: {
          _id: "tx3",
          title: "Snacks",
          paidBy: "user1",
          owedBy: [],
        },
        netBalance: 45,
      });
      expect(screen.getByText("₹0.00")).toBeInTheDocument();
      // projected = 45 - 0 = 45; current and projected displays are both +₹45.00
      // (Current card + New Balance card + impact note)
      expect(screen.getAllByText("+₹45.00")).toHaveLength(3);
    });

    it("projects a negative balance when the deduction goes below zero", () => {
      renderModal({
        deleteConfirm: {
          _id: "tx4",
          paidBy: { _id: "user1" },
          owedBy: [{ user: { _id: "friend1" }, amount: 500 }],
          amount: 500,
        },
        netBalance: 100,
      });
      // projected = 100 - 500 = -400 (rendered twice: New Balance card + impact note)
      expect(screen.getAllByText("-₹400.00")).toHaveLength(2);
      expect(screen.getByText("to pay")).toBeInTheDocument();
    });
  });

  describe("when the friend paid the expense", () => {
    it("shows '<friend> Paid' badge and adds the owed amount back to the balance", () => {
      renderModal({
        deleteConfirm: {
          _id: "tx5",
          title: "Cab",
          paidBy: "friend1",
          owedBy: [{ user: { _id: "user1" }, amount: 30 }],
          amount: 90,
        },
        friendName: { username: "Asha" },
        netBalance: 200,
      });
      expect(screen.getByText("Asha Paid")).toBeInTheDocument();
      expect(screen.getByText("₹30.00")).toBeInTheDocument();
      // projected = 200 + 30 = 230 (rendered twice: New Balance card + impact note)
      expect(screen.getAllByText("+₹230.00")).toHaveLength(2);
    });

    it("falls back to 'Friend Paid' when friendName is missing", () => {
      renderModal({
        deleteConfirm: {
          _id: "tx6",
          title: "Test",
          paidBy: { _id: "friend1" },
          owedBy: [{ user: { _id: "user1" }, amount: 10 }],
          amount: 10,
        },
        netBalance: 5,
      });
      expect(screen.getByText("Friend Paid")).toBeInTheDocument();
      // owedEntry found via matching userId; projected = 5 + 10 = 15
      expect(screen.getByText("₹10.00")).toBeInTheDocument();
      // rendered twice: New Balance card + impact note
      expect(screen.getAllByText("+₹15.00")).toHaveLength(2);
    });

    it("uses the amount fallback when the user's owed entry is missing", () => {
      renderModal({
        deleteConfirm: {
          _id: "tx7",
          paidBy: { name: "friend-no-id" },
          owedBy: [{ user: { _id: "user2" }, amount: 5 }],
          amount: 60,
        },
        netBalance: -10,
      });
      // paidBy object without _id: (undefined || obj) !== "user1" → not payer
      expect(screen.getByText("Friend Paid")).toBeInTheDocument();
      // projected = -10 + 60 = 50 (rendered twice: New Balance card + impact note)
      expect(screen.getByText("₹60.00")).toBeInTheDocument();
      expect(screen.getAllByText("+₹50.00")).toHaveLength(2);
    });
  });

  describe("display details", () => {
    it("shows 'Untitled Transaction' when the title is missing", () => {
      renderModal({ deleteConfirm: { paidBy: "user1", owedBy: [] }, netBalance: 0 });
      expect(screen.getByText("Untitled Transaction")).toBeInTheDocument();
    });

    it("shows the title when provided", () => {
      renderModal({
        deleteConfirm: { title: "Coffee run", paidBy: "user1", owedBy: [] },
        netBalance: 0,
      });
      expect(screen.getByText("Coffee run")).toBeInTheDocument();
    });

    it("renders the trash icon and balance impact labels", () => {
      renderModal({
        deleteConfirm: { title: "X", paidBy: "user1", owedBy: [], amount: 1 },
        netBalance: 2,
      });
      expect(screen.getByTestId("trash-icon")).toBeInTheDocument();
      expect(screen.getByText("Balance Impact (Net Position)")).toBeInTheDocument();
      expect(screen.getByText(/Once deleted/)).toBeInTheDocument();
    });
  });

  describe("actions", () => {
    const confirm = { paidBy: "user1", owedBy: [], amount: 10 };

    it("closes when the backdrop is clicked", () => {
      renderModal({ deleteConfirm: confirm, netBalance: 0 });
      // Click the outer overlay directly (not the inner panel)
      const overlay = document.querySelector('[class*="z-50"][class*="fixed"]');
      fireEvent.click(overlay);
      expect(setDeleteConfirm).toHaveBeenCalledWith(null);
    });

    it("closes when Cancel is clicked", () => {
      renderModal({ deleteConfirm: confirm, netBalance: 0 });
      fireEvent.click(screen.getByText("Cancel"));
      expect(setDeleteConfirm).toHaveBeenCalledWith(null);
    });

    it("calls handleDeleteExpense when Delete is clicked", () => {
      renderModal({ deleteConfirm: confirm, netBalance: 0 });
      fireEvent.click(screen.getByText("Delete"));
      expect(handleDeleteExpense).toHaveBeenCalledTimes(1);
    });

    it("disables the Delete button while loading", () => {
      renderModal({ deleteConfirm: confirm, netBalance: 0, loading: true });
      expect(screen.getByText("Delete")).toBeDisabled();
    });
  });

  describe("edge cases for owedEntry lookup (lines 11-12)", () => {
    it("finds owedBy entry when user is pay and friend has nested user object", () => {
      renderModal({
        deleteConfirm: {
          _id: "tx1",
          paidBy: { _id: "user1" },
          owedBy: [{ user: { _id: "friend1" }, amount: 50 }], // Line 11: o.user?._id
          amount: 100,
        },
        netBalance: 200,
      });
      expect(screen.getByText("You Paid")).toBeInTheDocument();
      expect(screen.getByText("₹50.00")).toBeInTheDocument();
    });

    it("finds owedBy entry when user is not pay and user reference is string (line 12)", () => {
      renderModal({
        deleteConfirm: {
          _id: "tx1",
          paidBy: { _id: "friend1" },
          owedBy: [{ user: "user1", amount: 30 }], // Line 12: (o.user?._id || o.user) === userId
          amount: 100,
        },
        netBalance: 100,
      });
      expect(screen.getByText("Friend Paid")).toBeInTheDocument();
      expect(screen.getByText("₹30.00")).toBeInTheDocument();
    });

    it("finds owedBy entry when user is pay and user reference is nested object", () => {
      renderModal({
        deleteConfirm: {
          _id: "tx1",
          paidBy: { _id: "user1" },
          owedBy: [{ user: { _id: "friend1" }, amount: 40 }], // Line 11: o.user?._id
          amount: 100,
        },
        netBalance: 200,
      });
      // User is payer, friend owes user 40, so txAmount = 40, projected = 200 - 40 = 160
      expect(screen.getAllByText("+₹160.00")[0]).toBeInTheDocument();
    });

    it("finds owedBy entry when user is not pay and user reference is nested object", () => {
      renderModal({
        deleteConfirm: {
          _id: "tx1",
          paidBy: { _id: "friend1" },
          owedBy: [{ user: { _id: "user1" }, amount: 25 }], // Line 12: (o.user?._id || o.user) === userId
          amount: 100,
        },
        netBalance: 50,
      });
      // User is not payer, user owes 25, so txAmount = 25, projected = 50 + 25 = 75
      expect(screen.getAllByText("+₹75.00")[0]).toBeInTheDocument();
    });
  });
});