// @vitest-environment jsdom

// =============================================================================
// frontend/tests/unit/controllers/transaction-history/activity.test.js
// -----------------------------------------------------------------------------
// Unit tests for the activity text formatter controller hook
// =============================================================================

import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook } from "@testing-library/react";
import { useGetActivityText } from "../../../../src/controllers/transaction-history/activity";

describe("useGetActivityText", () => {
  it("returns getActivityText function", () => {
    const { result } = renderHook((activityInfo) =>
      useGetActivityText(activityInfo)
    );
    expect(typeof result.current.getActivityText).toBe("function");
  });

  it("returns NO_ACTIVITY_DATA when no activityInfo", () => {
    const { result } = renderHook((activityInfo) =>
      useGetActivityText(activityInfo), { initialProps: null }
    );

    expect(result.current.getActivityText()).toBe("NO_ACTIVITY_DATA");
  });

  it("returns NO_ACTIVITY_DATA when activityInfo has no lastActive or updatedAt", () => {
    const { result } = renderHook((activityInfo) =>
      useGetActivityText(activityInfo), { initialProps: {} }
    );

    expect(result.current.getActivityText()).toBe("NO_ACTIVITY_DATA");
  });

  it("returns Active when last seen is very recent (<=10 seconds)", () => {
    const { result } = renderHook((activityInfo) =>
      useGetActivityText(activityInfo), { initialProps: { lastActive: new Date(Date.now()) } }
    );

    expect(result.current.getActivityText()).toBe("Active");
  });

  it("returns Last seen today at time when last seen is today", () => {
    const mockDate = new Date(Date.now() - 5 * 60 * 1000); // 5 minutes ago
    const { result } = renderHook((activityInfo) =>
      useGetActivityText(activityInfo), { initialProps: { lastActive: mockDate } }
    );

    expect(result.current.getActivityText()).toBe(`Last seen today at ${mockDate.toLocaleTimeString([], { hour: "numeric", minute: "numeric", hour12: true })}`);
  });

  it("returns Last seen yesterday at time when last seen is yesterday", () => {
    const mockDate = new Date(Date.now() - (24 * 60 * 60 * 1000 + 5 * 60 * 1000)); // yesterday + 5 min
    const { result } = renderHook((activityInfo) =>
      useGetActivityText(activityInfo), { initialProps: { lastActive: mockDate } }
    );

    expect(result.current.getActivityText()).toBe(`Last seen yesterday at ${mockDate.toLocaleTimeString([], { hour: "numeric", minute: "numeric", hour12: true })}`);
  });

  it("returns formatted date for last seen more than a day ago", () => {
    const mockDate = new Date(Date.now() - (3 * 24 * 60 * 60 * 1000)); // 3 days ago
    const { result } = renderHook((activityInfo) =>
      useGetActivityText(activityInfo), { initialProps: { lastActive: mockDate } }
    );

    expect(result.current.getActivityText()).toBe(`Last seen on ${mockDate.toLocaleDateString()} at ${mockDate.toLocaleTimeString([], { hour: "numeric", minute: "numeric", hour12: true })}`);
  });

  it("handles months ago", () => {
    const mockDate = new Date(Date.now() - (45 * 24 * 60 * 60 * 1000)); // 45 days ago
    const { result } = renderHook((activityInfo) =>
      useGetActivityText(activityInfo), { initialProps: { lastActive: mockDate } }
    );

    // 45 days ≈ 1.5 months, Math.floor(45/30) = 1 → "Last seen a month ago"
    expect(result.current.getActivityText()).toBe("Last seen a month ago");
  });

  it("handles years ago", () => {
    const mockDate = new Date(Date.now() - (3 * 365 * 24 * 60 * 60 * 1000)); // 3 years ago
    const { result } = renderHook((activityInfo) =>
      useGetActivityText(activityInfo), { initialProps: { lastActive: mockDate } }
    );

    expect(result.current.getActivityText()).toBe("Last seen 3 years ago");
  });

  it("uses updatedAt as fallback when lastActive is not present", () => {
    const mockDate = new Date(Date.now() - 5 * 60 * 1000); // 5 minutes ago
    const { result } = renderHook((activityInfo) =>
      useGetActivityText(activityInfo), { initialProps: { updatedAt: mockDate } }
    );

    expect(result.current.getActivityText()).toBe(`Last seen today at ${mockDate.toLocaleTimeString([], { hour: "numeric", minute: "numeric", hour12: true })}`);
  });

  it("handles lastActive in the future (clock skew)", () => {
    const mockDate = new Date(Date.now() + 15 * 1000); // 15 seconds in the future
    const { result } = renderHook((activityInfo) =>
      useGetActivityText(activityInfo), { initialProps: { lastActive: mockDate } }
    );

    // Future time with clock skew: 15 seconds future - 10 seconds = "Active"
    expect(result.current.getActivityText()).toBe("Active");
  });

  it("handles a month ago (diffMonths = 1)", () => {
    const mockDate = new Date(Date.now() - (30 * 24 * 60 * 60 * 1000)); // exactly 1 month ago
    const { result } = renderHook((activityInfo) =>
      useGetActivityText(activityInfo), { initialProps: { lastActive: mockDate } }
    );

    expect(result.current.getActivityText()).toBe("Last seen a month ago");
  });

  it("handles future lastActive with clock skew >= 10 seconds", () => {
    // 20 seconds in the future - should subtract 10 and show as "Active"
    const mockDate = new Date(Date.now() + 20 * 1000);
    const { result } = renderHook((activityInfo) =>
      useGetActivityText(activityInfo), { initialProps: { lastActive: mockDate } }
    );

    expect(result.current.getActivityText()).toBe("Active");
  });

  it("handles months ago (2-11 months)", () => {
    // 60 days ≈ 2 months, should output "two months ago"
    const mockDate = new Date(Date.now() - (60 * 24 * 60 * 60 * 1000));
    const { result } = renderHook((activityInfo) =>
      useGetActivityText(activityInfo), { initialProps: { lastActive: mockDate } }
    );

    expect(result.current.getActivityText()).toBe("Last seen two months ago");
  });

  it("handles a year ago (diffMonths = 12)", () => {
    const mockDate = new Date(Date.now() - (12 * 30 * 24 * 60 * 60 * 1000)); // 12 months
    const { result } = renderHook((activityInfo) =>
      useGetActivityText(activityInfo), { initialProps: { lastActive: mockDate } }
    );

    expect(result.current.getActivityText()).toBe("Last seen a year ago");
  });

  it("handles many years ago (diffMonths >= 12)", () => {
    const mockDate = new Date(Date.now() - (2 * 365 * 24 * 60 * 60 * 1000)); // 2 years
    const { result } = renderHook((activityInfo) =>
      useGetActivityText(activityInfo), { initialProps: { lastActive: mockDate } }
    );

    expect(result.current.getActivityText()).toBe("Last seen 2 years ago");
  });

  it("handles 3 weeks ago exactly", () => {
    const mockDate = new Date(Date.now() - (21 * 24 * 60 * 60 * 1000)); // exactly 3 weeks
    const { result } = renderHook((activityInfo) =>
      useGetActivityText(activityInfo), { initialProps: { lastActive: mockDate } }
    );

    expect(result.current.getActivityText()).toBe("Last seen three weeks ago");
  });

  it("handles 2 weeks ago exactly", () => {
    const mockDate = new Date(Date.now() - (14 * 24 * 60 * 60 * 1000)); // exactly 2 weeks
    const { result } = renderHook((activityInfo) =>
      useGetActivityText(activityInfo), { initialProps: { lastActive: mockDate } }
    );

    expect(result.current.getActivityText()).toBe("Last seen two weeks ago");
  });

  it("handles 1 week ago exactly", () => {
    const mockDate = new Date(Date.now() - (7 * 24 * 60 * 60 * 1000)); // exactly 1 week
    const { result } = renderHook((activityInfo) =>
      useGetActivityText(activityInfo), { initialProps: { lastActive: mockDate } }
    );

    expect(result.current.getActivityText()).toBe("Last seen a week ago");
  });
});