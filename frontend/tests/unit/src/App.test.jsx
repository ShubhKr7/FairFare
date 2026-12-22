// =============================================================================
// frontend/tests/unit/App.test.jsx
// -----------------------------------------------------------------------------
// UNIT tests for frontend/src/App.jsx — the module builds the whole
// createBrowserRouter route tree at import time. Importing the module and
// asserting on `router.routes` covers every statement in the file.
//
// Every module App.jsx imports is mocked so the router module can be imported
// without pulling the entire component tree (and its heavy icon/markdown
// dependencies) into the test.
// =============================================================================

// @vitest-environment jsdom

import { describe, it, expect, vi } from "vitest";
import React from "react";

// ── Mock every module App.jsx wires into the router ─────────────────────────
vi.mock("../../../src/components/DashBoard", () => ({ default: () => null }));
vi.mock("../../../src/components/home", () => ({ default: () => null }));
vi.mock("../../../src/components/login", () => ({ default: () => null }));
vi.mock("../../../src/components/signup", () => ({ default: () => null }));
vi.mock("../../../src/components/referralSignUp", () => ({ default: () => null }));
vi.mock("../../../src/components/features", () => ({ default: () => null }));
vi.mock("../../../src/pages/Profile", () => ({ default: () => null }));
vi.mock("../../../src/components/ProtectedRoutes", () => ({ default: () => null }));
vi.mock("../../../src/components/addFriend", () => ({ default: () => null }));
vi.mock("../../../src/components/addTrip", () => ({ default: () => null }));
vi.mock("../../../src/components/addExpense", () => ({ default: () => null }));
vi.mock("../../../src/components/forgotPassword", () => ({ default: () => null }));
vi.mock("../../../src/components/changePassword", () => ({ default: () => null }));
vi.mock("../../../src/components/tripDetails", () => ({ default: () => null }));
vi.mock("../../../src/components/addMembers", () => ({ default: () => null }));
vi.mock("../../../src/components/AllTripsPage", () => ({ default: () => null }));
vi.mock("../../../src/components/AllExpenses", () => ({ default: () => null }));
vi.mock("../../../src/components/CashMapAI", () => ({ default: () => null }));
vi.mock("../../../src/components/documentation", () => ({ default: () => null }));
vi.mock("../../../src/components/PublicProfile", () => ({ default: () => null }));
vi.mock("../../../src/components/RemoveMembers", () => ({ default: () => null }));
vi.mock("../../../src/components/editExpense", () => ({ default: () => null }));
vi.mock("../../../src/pages/TransactionHistory", () => ({ default: () => null }));
vi.mock("../../../src/components/Categories", () => ({ default: () => null }));
vi.mock("../../../src/components/Analytics", () => ({ default: () => null }));
vi.mock("../../../src/components/Subcategories", () => ({ default: () => null }));
vi.mock("../../../src/components/Expenses", () => ({ default: () => null }));
vi.mock("../../../src/components/AllFriends", () => ({ default: () => null }));
vi.mock("../../../src/components/SetupProfile", () => ({ default: () => null }));
vi.mock("../../../src/components/PersonalExpense", () => ({ default: () => null }));
vi.mock("../../../src/components/EditPersonalTransaction", () => ({ default: () => null }));
vi.mock("../../../src/components/ActivityPage", () => ({ default: () => null }));
vi.mock("../../../src/components/Settings", () => ({ default: () => null }));
vi.mock("../../../src/AppLayout", () => ({ default: () => null }));
vi.mock("../../../src/NotFound", () => ({ default: () => null }));
vi.mock("../../../src/ShareTarget", () => ({ default: () => null }));
vi.mock("firebase/app", () => ({
  initializeApp: vi.fn(),
  getMessaging: vi.fn(),
}));

vi.mock("firebase/auth", () => ({
  getAuth: vi.fn(),
  GoogleAuthProvider: vi.fn(),
}));

vi.mock("firebase/messaging", () => ({
  getMessaging: vi.fn(),
}));

import router from "../../../src/App.jsx";
import AppLayout from "../../../src/AppLayout.jsx";
import NotFound from "../../../src/NotFound.jsx";
import ShareTarget from "../../../src/ShareTarget.jsx";

const EXPECTED_CHILD_PATHS = [
  "dash",
  "profile",
  "settings",
  "activity/:userId",
  "analytics",
  "categories",
  "subcategories",
  "expenses",
  "add-expense",
  "personal-expenses",
  "expense/edit",
  "personal-expense/edit",
  "add-members/:groupId",
  "remove-members/:groupId",
  "allExpenses",
  "addFriend",
  "allTrips",
  "tripDetails/:tripId",
  "change-password",
  "addTrip",
  "friends",
  "transaction-history/:friendId",
  "FairAI",
  "setup-profile",
  "share-target",
  "signup/:referId",
  "signup",
  "login",
  "",
  "features",
  "forgot-password",
  "*",
  "/public-profile/:userId",
  "/documentation",
];

describe("App router module", () => {
  it("exports a router whose root path is /", () => {
    expect(router).toBeDefined();
    expect(router.routes).toHaveLength(1);
    expect(router.routes[0].path).toBe("/");
  });

  it("wraps the whole app in AppLayout", () => {
    expect(React.isValidElement(router.routes[0].element)).toBe(true);
    expect(router.routes[0].element.type).toBe(AppLayout);
  });

  it("declares every child route in order", () => {
    const paths = router.routes[0].children.map((child) => child.path);
    expect(paths).toEqual(EXPECTED_CHILD_PATHS);
  });

  it("gives every child route a renderable element", () => {
    for (const child of router.routes[0].children) {
      expect(React.isValidElement(child.element)).toBe(true);
    }
  });

  it("uses ShareTarget for the share-target route", () => {
    const shareTarget = router.routes[0].children.find(
      (child) => child.path === "share-target"
    );
    expect(shareTarget.element.type).toBe(ShareTarget);
  });

  it("uses NotFound for the catch-all route", () => {
    const catchAll = router.routes[0].children.find((child) => child.path === "*");
    expect(catchAll.element.type).toBe(NotFound);
  });
});