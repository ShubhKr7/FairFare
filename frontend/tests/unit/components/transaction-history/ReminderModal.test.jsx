// =============================================================================
// frontend/tests/unit/components/transaction-history/ReminderModal.test.jsx
// Unit tests for the ReminderModal component
// =============================================================================

// @vitest-environment jsdom

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import React from "react";
import { render, screen, fireEvent, cleanup, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { ReminderModal } from "../../../../src/components/transaction-history/ReminderModal";

describe("ReminderModal component", () => {
  const handleSendReminder = vi.fn();
  const setShowReminderConfirm = vi.fn();

  const renderModal = (overrides = {}) =>
    render(
      <ReminderModal
        showReminderConfirm={true}
        netBalance={120.5}
        friendName={{ username: "Asha" }}
        handleSendReminder={handleSendReminder}
        loading={false}
        setShowReminderConfirm={setShowReminderConfirm}
        {...overrides}
      />
    );

  beforeEach(() => {
    vi.clearAllMocks();
    handleSendReminder.mockResolvedValue();
  });

  afterEach(() => {
    cleanup();
  });

  it("renders nothing when showReminderConfirm is false", () => {
    renderModal({ showReminderConfirm: false });
    expect(screen.queryByText("Send Payment Reminder?")).toBeNull();
  });

  it("shows the friend name, balance and effect text when visible", () => {
    renderModal();
    expect(screen.getByText("Send Payment Reminder?")).toBeInTheDocument();
    // "Asha" is standalone only in the <strong>; the effect line's name is inline text
    expect(screen.getAllByText("Asha")).toHaveLength(1);
    expect(screen.getByText("+₹120.50")).toBeInTheDocument();
    expect(screen.getByText(/push notification/)).toBeInTheDocument();
  });

  it("falls back to 'Friend' when friendName is missing", () => {
    renderModal({ friendName: undefined });
    // "to Friend to settle" - Friend appears once in the text
    expect(screen.getAllByText("Friend")).toHaveLength(1);
  });

  it("displays the absolute balance for negative net balances", () => {
    renderModal({ netBalance: -45.25 });
    expect(screen.getByText("+₹45.25")).toBeInTheDocument();
  });

  it("closes when the backdrop is clicked", () => {
    renderModal();
    const overlay = document.querySelector('[class*="z-50"][class*="absolute"]');
    fireEvent.click(overlay);
    expect(setShowReminderConfirm).toHaveBeenCalledWith(false);
  });

  it("closes when Cancel is clicked", () => {
    renderModal();
    fireEvent.click(screen.getByText("Cancel"));
    expect(setShowReminderConfirm).toHaveBeenCalledWith(false);
  });

  it("calls handleSendReminder when Send Reminder is clicked", async () => {
    renderModal();
    fireEvent.click(screen.getByText("Send Reminder"));
    await waitFor(() => expect(handleSendReminder).toHaveBeenCalledTimes(1));
  });

  it("disables Send Reminder while loading", () => {
    renderModal({ loading: true });
    expect(screen.getByText("Send Reminder")).toBeDisabled();
  });

  it("does not close on interaction with the inner panel", () => {
    renderModal();
    fireEvent.click(screen.getByText("Send Payment Reminder?"));
    expect(setShowReminderConfirm).not.toHaveBeenCalled();
  });
});