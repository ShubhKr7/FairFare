// =============================================================================
// frontend/tests/unit/AppLayout.test.jsx
// -----------------------------------------------------------------------------
// UNIT tests for frontend/src/AppLayout.jsx — the app shell: page tracking,
// terms popup, quick-add/voice shortcuts, offline handling, and the
// bottom-navbar + quick-add modal wiring.
// =============================================================================

// @vitest-environment jsdom

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import React from "react";
import {
  render,
  screen,
  fireEvent,
  waitFor,
  cleanup,
  act,
} from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { MemoryRouter, Routes, Route } from "react-router-dom";

// ── Mock react-icons/fa locally (global stub only has FaBell/FaShareAlt) ────
vi.mock("react-icons/fa", () => ({
  FaBell: () => React.createElement("svg", { "data-testid": "fa-bell-icon" }),
  FaShareAlt: () =>
    React.createElement("svg", { "data-testid": "fa-share-alt-icon" }),
  FaMagic: () =>
    React.createElement("svg", { "data-testid": "fa-magic-icon" }),
  FaRobot: () =>
    React.createElement("svg", { "data-testid": "fa-robot-icon" }),
}));

// ── Module mocks ─────────────────────────────────────────────────────────────

const { cookies, mockApi, mockToaster } = vi.hoisted(() => ({
  cookies: {},
  mockApi: { get: vi.fn(), post: vi.fn() },
  mockToaster: () => React.createElement("div", { "data-testid": "toaster" }),
}));

vi.mock("js-cookie", () => ({
  default: {
    get: (key) => (key in cookies ? cookies[key] : undefined),
  },
}));

vi.mock("../../../src/utils/api", () => ({ default: mockApi }));

// App-lock behavior is covered by AppLockGate tests; keep these tests scoped
// to AppLayout's terms and navigation behavior.
vi.mock("../../../src/components/AppLockGate", () => ({
  default: ({ children }) => children,
}));

vi.mock("react-hot-toast", () => ({
  Toaster: mockToaster,
  default: mockToaster,
}));

vi.mock("../../../src/components/TermsPopup", () => ({
  default: function TermsPopupMock({ isOpen, terms = [], onAccept }) {
    if (!isOpen) return null;
    return React.createElement(
      "div",
      { "data-testid": "terms-popup" },
      ...terms.map((term) =>
        React.createElement(
          "button",
          {
            key: term._id,
            "data-testid": `accept-term-${term._id}`,
            onClick: () => onAccept(term._id),
          },
          `Accept ${term._id}`
        )
      )
    );
  },
}));

vi.mock("../../../src/components/BottomNavbar", () => ({
  default: function BottomNavbarMock({ onAddClick }) {
    return React.createElement(
      "nav",
      { "data-testid": "bottom-navbar" },
      React.createElement(
        "button",
        { "data-testid": "navbar-add", onClick: onAddClick },
        "Add"
      )
    );
  },
}));

vi.mock("../../../src/pages/QuickAddExpenseModal", () => ({
  default: function QuickAddExpenseModalMock({
    isOpen,
    onClose,
    autoStartVoice = false,
    initialMode,
    prefill,
  }) {
    if (!isOpen) return null;
    return React.createElement(
      "div",
      {
        "data-testid": "quick-modal",
        "data-auto-start": String(autoStartVoice),
        "data-mode": initialMode == null ? "" : String(initialMode),
        "data-prefill": prefill ? JSON.stringify(prefill) : "",
      },
      React.createElement(
        "button",
        { "data-testid": "close-quick", onClick: onClose },
        "Close"
      )
    );
  },
}));

import AppLayout from "../../../src/AppLayout";

// ── Helpers ──────────────────────────────────────────────────────────────────

const originalOnLineDescriptor = Object.getOwnPropertyDescriptor(
  Object.getPrototypeOf(navigator),
  "onLine"
);

function setOnline(online) {
  Object.defineProperty(navigator, "onLine", {
    value: online,
    configurable: true,
    writable: true,
  });
}

function setCookies(obj = {}) {
  for (const key of Object.keys(cookies)) delete cookies[key];
  Object.assign(cookies, obj);
}

function renderAt(initialPath) {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <Routes>
        <Route element={<AppLayout />}>
          <Route path="log-in" element={<div data-testid="page-login">login page</div>} />
          <Route path="dashboard" element={<div data-testid="page-dash">dash page</div>} />
          <Route path="sign-up/:referId" element={<div data-testid="page-signup">signup</div>} />
          <Route path="public-profile/:userId" element={<div data-testid="page-public-profile">public profile</div>} />
          <Route path="transaction-history/:friendId" element={<div data-testid="page-transaction-history">history</div>} />
          <Route path="tripDetails/:tripId" element={<div data-testid="page-trip-details">trip details</div>} />
          <Route path="add-members/:groupId" element={<div data-testid="page-add-members">add members</div>} />
          <Route path="remove-members/:groupId" element={<div data-testid="page-remove-members">remove members</div>} />
          <Route path="setup-profile" element={<div data-testid="page-setup-profile">setup profile</div>} />
        </Route>
      </Routes>
    </MemoryRouter>
  );
}

describe("AppLayout", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    setCookies({});
    setOnline(true);
    sessionStorage.clear();
    delete window.gtag;
    vi.spyOn(window.history, "replaceState").mockImplementation(() => { });
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    delete window.gtag;
    Object.defineProperty(navigator, "onLine", originalOnLineDescriptor);
  });

  describe("page tracking and navigation", () => {
    it("configures gtag when available and scrolls to top on every render", () => {
      const gtag = vi.fn();
      window.gtag = gtag;

      renderAt("/dashboard");

      expect(window.scrollTo).toHaveBeenCalledWith({
        top: 0,
        left: 0,
        behavior: "smooth",
      });
      expect(gtag).toHaveBeenCalledWith("config", "G-Z1QKE3M5CQ", {
        page_path: "/dashboard",
      });
    });

    it("does not crash when gtag is absent", () => {
      renderAt("/dashboard");
      expect(screen.getByTestId("page-dash")).toBeInTheDocument();
    });

    it("hides the bottom navbar on public routes", () => {
      renderAt("/log-in");

      expect(screen.getByTestId("page-login")).toBeInTheDocument();
      expect(screen.queryByTestId("bottom-navbar")).not.toBeInTheDocument();
    });

    it("shows the bottom navbar on protected routes", () => {
      renderAt("/dashboard");

      expect(screen.getByTestId("page-dash")).toBeInTheDocument();
      expect(screen.getByTestId("bottom-navbar")).toBeInTheDocument();
    });
  });

  describe("dynamic public routes (isPublicRoute regexes)", () => {
    it.each([
      ["/sign-up/abc", "page-signup"],
      ["/public-profile/u1", "page-public-profile"],
      ["/transaction-history/f1", "page-transaction-history"],
      ["/tripDetails/t1", "page-trip-details"],
      ["/add-members/g1", "page-add-members"],
      ["/remove-members/g1", "page-remove-members"],
      ["/setup-profile", "page-setup-profile"],
    ])(
      "treats %s as a public route and hides the bottom navbar",
      (path, pageTestId) => {
        renderAt(path);

        expect(screen.getByTestId(pageTestId)).toBeInTheDocument();
        expect(screen.queryByTestId("bottom-navbar")).not.toBeInTheDocument();
      }
    );
  });

  describe("terms popup", () => {
    it("does not check terms when the user is not authenticated", async () => {
      renderAt("/dashboard");
      await act(async () => { });

      expect(mockApi.get).not.toHaveBeenCalled();
      expect(screen.queryByTestId("terms-popup")).not.toBeInTheDocument();
    });

    it("opens the popup when mustSign is true and hides the navbar meanwhile", async () => {
      setCookies({ authToken: "token", id: "user_1" });
      mockApi.get.mockResolvedValue({
        data: {
          mustSign: true,
          terms: [
            { _id: "t1", hasAgreed: false },
            { _id: "t2", hasAgreed: true },
          ],
        },
      });

      renderAt("/dashboard");
      await screen.findByTestId("terms-popup");

      expect(screen.getByTestId("accept-term-t1")).toBeInTheDocument();
      expect(screen.getByTestId("accept-term-t2")).toBeInTheDocument();
      expect(screen.queryByTestId("bottom-navbar")).not.toBeInTheDocument();
    });

    it("does not open the popup when mustSign is false", async () => {
      setCookies({ authToken: "token", id: "user_1" });
      mockApi.get.mockResolvedValue({
        data: { mustSign: false, terms: [] },
      });

      renderAt("/dashboard");
      await waitFor(() => expect(mockApi.get).toHaveBeenCalledTimes(1));

      expect(screen.queryByTestId("terms-popup")).not.toBeInTheDocument();
    });

    it("does not open the popup when the response has no data", async () => {
      setCookies({ authToken: "token", id: "user_1" });
      mockApi.get.mockResolvedValue({ data: null });

      renderAt("/dashboard");
      await waitFor(() => expect(mockApi.get).toHaveBeenCalledTimes(1));

      expect(screen.queryByTestId("terms-popup")).not.toBeInTheDocument();
    });

    it("skips the terms check entirely while offline", async () => {
      setCookies({ authToken: "token", id: "user_1" });
      setOnline(false);

      renderAt("/dashboard");
      await act(async () => { });

      expect(mockApi.get).not.toHaveBeenCalled();
    });

    it("closes the popup once every term is accepted", async () => {
      setCookies({ authToken: "token", id: "user_1" });
      mockApi.get.mockResolvedValue({
        data: {
          mustSign: true,
          terms: [
            { _id: "t1", hasAgreed: false },
            { _id: "t2", hasAgreed: true },
          ],
        },
      });
      mockApi.post.mockResolvedValue({ data: {} });

      renderAt("/dashboard");
      await screen.findByTestId("accept-term-t1");

      fireEvent.click(screen.getByTestId("accept-term-t1"));

      expect(mockApi.post).toHaveBeenCalledWith("/terms/accept", {
        termId: "t1",
      });
      // popup closed → navbar is back
      await screen.findByTestId("bottom-navbar");
      expect(screen.queryByTestId("terms-popup")).not.toBeInTheDocument();
    });

    it("keeps the popup open when not all terms are agreed yet", async () => {
      setCookies({ authToken: "token", id: "user_1" });
      mockApi.get.mockResolvedValue({
        data: {
          mustSign: true,
          terms: [
            { _id: "t1", hasAgreed: false },
            { _id: "t2", hasAgreed: false },
          ],
        },
      });
      mockApi.post.mockResolvedValue({ data: {} });

      renderAt("/dashboard");
      await screen.findByTestId("accept-term-t1");

      fireEvent.click(screen.getByTestId("accept-term-t1"));
      await act(async () => { });

      expect(screen.getByTestId("terms-popup")).toBeInTheDocument();
      expect(screen.queryByTestId("bottom-navbar")).not.toBeInTheDocument();
    });

    it("logs an error when the terms check fails", async () => {
      setCookies({ authToken: "token", id: "user_1" });
      mockApi.get.mockRejectedValue(new Error("network down"));
      const errorSpy = vi.spyOn(console, "error").mockImplementation(() => { });

      renderAt("/dashboard");
      await waitFor(() => expect(mockApi.get).toHaveBeenCalledTimes(1));

      expect(errorSpy).toHaveBeenCalledWith(
        "Error checking terms status:",
        expect.any(Error)
      );
      expect(screen.queryByTestId("terms-popup")).not.toBeInTheDocument();

      errorSpy.mockRestore();
    });

    it("logs an error and keeps the popup open when accepting terms fails", async () => {
      setCookies({ authToken: "token", id: "user_1" });
      mockApi.get.mockResolvedValue({
        data: {
          mustSign: true,
          terms: [
            { _id: "t1", hasAgreed: false },
            { _id: "t2", hasAgreed: false },
          ],
        },
      });
      mockApi.post.mockRejectedValue(new Error("accept failed"));
      const errorSpy = vi.spyOn(console, "error").mockImplementation(() => { });

      renderAt("/dashboard");
      await screen.findByTestId("accept-term-t1");

      fireEvent.click(screen.getByTestId("accept-term-t1"));
      await waitFor(() =>
        expect(errorSpy).toHaveBeenCalledWith(
          "Error accepting terms:",
          expect.any(Error)
        )
      );

      expect(screen.getByTestId("terms-popup")).toBeInTheDocument();

      errorSpy.mockRestore();
    });
  });

  describe("quick-add shortcuts", () => {
    it("auto-starts voice and opens the modal for ?voice=true", () => {
      renderAt("/dashboard?voice=true");

      const modal = screen.getByTestId("quick-modal");
      expect(modal.getAttribute("data-auto-start")).toBe("true");
      expect(modal.getAttribute("data-mode")).toBe("");
      expect(modal.getAttribute("data-prefill")).toBe("");
      expect(window.history.replaceState).toHaveBeenCalled();
    });

    it("opens the modal pre-filled from sessionStorage for ?quickAdd=true", () => {
      sessionStorage.setItem(
        "quickAddPrefill",
        JSON.stringify({ mode: "friends", amount: "100" })
      );

      renderAt("/dashboard?quickAdd=true");

      const modal = screen.getByTestId("quick-modal");
      expect(JSON.parse(modal.getAttribute("data-prefill"))).toEqual({
        mode: "friends",
        amount: "100",
      });
      expect(modal.getAttribute("data-mode")).toBe("friends");
      expect(sessionStorage.getItem("quickAddPrefill")).toBeNull();
      expect(window.history.replaceState).toHaveBeenCalled();
    });

    it("does not open the modal for ?quickAdd=true when no prefill is stored", () => {
      renderAt("/dashboard?quickAdd=true");

      expect(screen.queryByTestId("quick-modal")).not.toBeInTheDocument();
      expect(sessionStorage.getItem("quickAddPrefill")).toBeNull();
      expect(window.history.replaceState).toHaveBeenCalled();
    });

    it("logs an error when the stored prefill is invalid JSON", () => {
      sessionStorage.setItem("quickAddPrefill", "{not json");
      const errorSpy = vi.spyOn(console, "error").mockImplementation(() => { });

      renderAt("/dashboard?quickAdd=true");

      expect(errorSpy).toHaveBeenCalledWith(
        "Could not read quick-add prefill:",
        expect.any(Error)
      );
      expect(screen.queryByTestId("quick-modal")).not.toBeInTheDocument();
      expect(sessionStorage.getItem("quickAddPrefill")).toBeNull();

      errorSpy.mockRestore();
    });
  });

  describe("offline handling", () => {
    it("shows the banner and redirects to /dashboard when offline on a public route", () => {
      setOnline(false);

      renderAt("/log-in");

      expect(screen.getByText(/offline/i)).toBeInTheDocument();
      expect(screen.getByTestId("page-dash")).toBeInTheDocument();
      expect(screen.queryByTestId("page-login")).not.toBeInTheDocument();
    });

    it("shows the offline banner on /dashboard while offline", () => {
      setOnline(false);

      renderAt("/dashboard");

      expect(screen.getByText(/offline/i)).toBeInTheDocument();
      expect(screen.getByTestId("page-dash")).toBeInTheDocument();
    });

    it("clears the banner when the connection comes back online", () => {
      setOnline(false);

      renderAt("/dashboard");
      expect(screen.getByText(/offline/i)).toBeInTheDocument();

      setOnline(true);
      fireEvent(window, new Event("online"));

      expect(
        screen.queryByText(/offline/i)
      ).not.toBeInTheDocument();
    });

    it("re-syncs the connection status on focus and visibilitychange", () => {
      setOnline(false);

      renderAt("/dashboard");

      fireEvent(window, new Event("focus"));
      expect(screen.getByText(/offline/i)).toBeInTheDocument();

      document.dispatchEvent(new Event("visibilitychange"));
      expect(screen.getByText(/offline/i)).toBeInTheDocument();
    });
  });

  describe("quick-add modal via navbar", () => {
    it("opens the modal from the navbar add button and resets state on close", () => {
      renderAt("/dashboard");

      expect(screen.queryByTestId("quick-modal")).not.toBeInTheDocument();

      fireEvent.click(screen.getByTestId("navbar-add"));
      const modal = screen.getByTestId("quick-modal");
      expect(modal.getAttribute("data-auto-start")).toBe("false");

      fireEvent.click(screen.getByTestId("close-quick"));
      expect(screen.queryByTestId("quick-modal")).not.toBeInTheDocument();
      expect(screen.getByTestId("bottom-navbar")).toBeInTheDocument();
    });
  });
});
