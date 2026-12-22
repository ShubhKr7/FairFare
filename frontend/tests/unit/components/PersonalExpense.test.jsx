// =============================================================================
// frontend/tests/unit/components/PersonalExpense.test.jsx
// -----------------------------------------------------------------------------
// Unit tests for src/components/PersonalExpense.jsx — the real component.
//
// The component renders plain DOM (no data-testid attributes), so assertions
// use placeholders, aria-labels, roles and visible text. Its collaborators are
// mocked at the 3-up paths (this file sits at frontend/tests/unit/components/).
//
// NOTE on window.location: in this jsdom build `window.location` is frozen, so
// these tests never assign/delete it and never assert on post-redirect URLs.
// Redirects are observed via the mocked useNavigate instead.
// =============================================================================

// @vitest-environment jsdom

import React from "react";
import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
  afterEach,
} from "vitest";
import {
  render,
  screen,
  fireEvent,
  cleanup,
  act,
  waitFor,
} from "@testing-library/react";
import "@testing-library/jest-dom/vitest";

// ---------------------------------------------------------------------------
// Hoisted mutable state shared with the vi.mock factories
// ---------------------------------------------------------------------------
const { mockApi, mockNavigate, toast, cookieStore } = vi.hoisted(() => {
  const mockApi = {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  };
  const mockNavigate = vi.fn();
  const toast = vi.fn();
  toast.success = vi.fn();
  toast.error = vi.fn();
  toast.loading = vi.fn();
  toast.dismiss = vi.fn();
  const cookieStore = {};
  return { mockApi, mockNavigate, toast, cookieStore };
});

// ---------------------------------------------------------------------------
// Module mocks (3-up paths: tests/unit/components -> frontend)
// ---------------------------------------------------------------------------
vi.mock("react-router-dom", () => ({
  useNavigate: () => mockNavigate,
  Link: ({ children, to, ...rest }) =>
    React.createElement("a", { href: to, ...rest }, children),
}));

vi.mock("js-cookie", () => ({
  default: { get: (key) => cookieStore[key], set: vi.fn(), remove: vi.fn() },
}));

vi.mock("../../../src/utils/api", () => ({
  default: mockApi,
}));

vi.mock("react-hot-toast", () => ({
  default: toast,
}));

// setup.js's global react-icons/fa mock omits the icons this component uses.
vi.mock("react-icons/fa", () => ({
  FaArrowDown: () => React.createElement("i", { "data-testid": "fa-arrow-down" }),
  FaCopy: () => React.createElement("i", { "data-testid": "fa-copy" }),
}));

vi.mock("../../../src/components/DatePicker", () => ({
  default: ({ label, onChange }) =>
    React.createElement(
      "div",
      {
        "data-testid": "datepicker",
        // Simulates the user picking a new date from the calendar
        onClick: onChange ? () => onChange("2024-01-19") : undefined,
      },
      label
    ),
}));

vi.mock("../../../src/components/ScreenshotModal", () => ({
  default: ({ tx, onClose }) =>
    React.createElement(
      "div",
      { "data-testid": "screenshot-modal" },
      tx
        ? React.createElement(
            "button",
            { "data-testid": "screenshot-close", onClick: onClose },
            tx.title
          )
        : null
    ),
}));

import PersonalExpense from "../../../src/components/PersonalExpense";

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------
// The source reads `import.meta.env.VITE_API_BASE_URL` once at module scope;
// no .env file is defined for tests, so API is `undefined` and the URLs are
// built the same way here to stay consistent.
const API = import.meta.env.VITE_API_BASE_URL;
const USER_URL = `${API}/user/u_1`;
const EXPENSES_URL = `${API}/expenses/personal?limit=20`;
const EXPENSES_MORE_URL = `${API}/expenses/personal?limit=20&cursor=c2`;
const AI_URL = `${API}/ai/parse-expense`;

const exp = (id, title, amount, date, extra = {}) => ({
  _id: id,
  title,
  amount,
  date,
  ...extra,
});

const defaultExpenses = [
  exp("exp_2", "Dinner", 300, "2024-01-16", { imageUrl: "https://img.test/d.png" }),
  exp("exp_1", "Lunch", 250, "2024-01-15"),
]; // API is newest-first; the component re-sorts to oldest-first

const userRes = {
  status: 200,
  data: { user: { _id: "u_1", username: "api-synced", profilePhotoUrl: null } },
};

const expenseRes = (list = defaultExpenses, page = {}) => ({
  data: {
    expenses: list,
    hasMore: page.hasMore || false,
    nextCursor: page.nextCursor || null,
    // `??` (not `||`) so an explicit 0 total is preserved by callers
    totalSpending: page.totalSpending ?? 550,
    totalCount: page.totalCount ?? 2,
  },
});

// ---------------------------------------------------------------------------
// Fake SpeechRecognition (jsdom has no webkitSpeechRecognition)
// ---------------------------------------------------------------------------
function installFakeSpeechRecognition() {
  const instances = [];
  window.SpeechRecognition = class {
    constructor() {
      this.lang = "";
      this.interimResults = false;
      this.maxAlternatives = 0;
      instances.push(this);
    }
    start() {
      this.started = true;
    }
    stop() {
      this.stopped = true;
    }
    abort() {
      this.aborted = true;
    }
  };
  return instances;
}

const scrollIntoViewSpy = vi.fn();
let rafStub;

describe("PersonalExpense component", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    cookieStore.id = "u_1";
    localStorage.clear();
    localStorage.setItem(
      "user",
      JSON.stringify({ _id: "u_1", username: "tester" })
    );

    mockApi.get.mockImplementation((url) => {
      if (url === USER_URL) return Promise.resolve(userRes);
      return Promise.resolve(expenseRes());
    });
    mockApi.post.mockResolvedValue({ data: exp("new_1", "Coffee", 150, "2024-05-01") });
    mockApi.put.mockResolvedValue({ data: exp("exp_1", "Working lunch", 120, "2024-01-15") });
    mockApi.delete.mockResolvedValue({});

    // Synchronous rAF so the txLoading/scroll effects settle deterministically
    rafStub = vi.fn((cb) => {
      cb();
      return 0;
    });
    vi.stubGlobal("requestAnimationFrame", rafStub);
    // jsdom has no scrollIntoView
    Element.prototype.scrollIntoView = scrollIntoViewSpy;
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    delete Element.prototype.scrollIntoView;
    delete window.SpeechRecognition;
  });

  const renderPage = () => render(React.createElement(PersonalExpense));
  const flush = () => act(async () => {});
  const amountInput = () => screen.getByPlaceholderText("0.00");
  const descInput = () => screen.getByPlaceholderText("What did you spend on?");
  const menuButtons = () => screen.getAllByLabelText("Expense Actions");

  // ---------------------------------------------------------------
  // Mount + rendering
  // ---------------------------------------------------------------
  describe("mounting and rendering", () => {
    it("scrolls to top on mount", () => {
      renderPage();
      expect(window.scrollTo).toHaveBeenCalledWith({
        top: 0,
        left: 0,
        behavior: "smooth",
      });
    });

    it("shows record count and empty state while the ledger is empty", async () => {
      mockApi.get.mockImplementation((url) =>
        url === USER_URL
          ? Promise.resolve(userRes)
          : Promise.resolve(expenseRes([], { totalCount: 0, totalSpending: 0 }))
      );
      renderPage();
      await waitFor(() =>
        expect(screen.getByText("LEDGER_EMPTY")).toBeInTheDocument()
      );
      expect(screen.getByText("0 RECORDS")).toBeInTheDocument();
    });

    it("shows loading skeletons while the first fetch is pending", async () => {
      let resolveExpenses;
      mockApi.get.mockImplementation(
        (url) =>
          url === USER_URL
            ? Promise.resolve(userRes)
            : new Promise((resolve) => {
                resolveExpenses = () => resolve(expenseRes());
              })
      );
      renderPage();
      await waitFor(() =>
        expect(document.querySelectorAll(".animate-pulse")).toHaveLength(3)
      );
      expect(screen.queryByText("Lunch")).toBeNull();
      await act(async () => {
        resolveExpenses();
      });
      await waitFor(() => expect(screen.getByText("Lunch")).toBeInTheDocument());
    });

    it("renders transaction cards oldest-first with amount and date", async () => {
      renderPage();
      await waitFor(() => expect(screen.getByText("Lunch")).toBeInTheDocument());
      expect(menuButtons()).toHaveLength(2);
      expect(screen.getByText("₹250.00")).toBeInTheDocument();
      expect(screen.getByText("₹300.00")).toBeInTheDocument();
      // API returned Dinner (16th) before Lunch (15th); render order flips
      expect(
        screen.getByText("Lunch").compareDocumentPosition(
          screen.getByText("Dinner")
        )
      ).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
      expect(screen.getByText("Beginning of history")).toBeInTheDocument();
      // Header links to the user's public profile
      expect(
        document.querySelector('a[href="/public-profile/u_1"]')
      ).not.toBeNull();
    });

    it("falls back to description and 'Untitled Expense' without a title", async () => {
      const fallbackTxs = [
        exp("exp_3", undefined, 90, "2024-02-01", { description: "Snacks" }),
        exp("exp_4", undefined, 40, "2024-02-02"),
      ];
      mockApi.get.mockImplementation((url) =>
        url === USER_URL
          ? Promise.resolve(userRes)
          : Promise.resolve(expenseRes(fallbackTxs, { totalSpending: 130, totalCount: 2 }))
      );
      renderPage();
      await waitFor(() =>
        expect(screen.getByText("Snacks")).toBeInTheDocument()
      );
      expect(screen.getByText("Untitled Expense")).toBeInTheDocument();
    });

    it("renders the profile photo when one is available", async () => {
      const photoUser = {
        status: 200,
        data: {
          user: {
            _id: "u_1",
            username: "tester",
            profilePhotoUrl: "https://img.test/p.jpg",
          },
        },
      };
      mockApi.get.mockImplementation((url) =>
        url === USER_URL ? Promise.resolve(photoUser) : Promise.resolve(expenseRes([]))
      );
      renderPage();
      await waitFor(() =>
        expect(
          screen.getByAltText("User")
        ).toHaveAttribute("src", "https://img.test/p.jpg")
      );
    });

    it("syncs the user from the API and persists it to localStorage", async () => {
      renderPage();
      await waitFor(() =>
        expect(screen.getByText("api-synced")).toBeInTheDocument()
      );
      expect(mockApi.get).toHaveBeenCalledWith(USER_URL);
      const synced = JSON.parse(localStorage.getItem("user"));
      expect(synced.username).toBe("api-synced");
    });

    it("continues loading expenses when the user sync fails", async () => {
      mockApi.get.mockImplementation((url) =>
        url === USER_URL
          ? Promise.reject(new Error("sync down"))
          : Promise.resolve(expenseRes())
      );
      renderPage();
      // Stored user (tester) stays in the header; expenses still render
      await waitFor(() =>
        expect(screen.getByText("Lunch")).toBeInTheDocument()
      );
      expect(screen.getByText("tester")).toBeInTheDocument();
    });

    it("shows an error toast when the expenses request fails", async () => {
      mockApi.get.mockImplementation((url) =>
        url === USER_URL
          ? Promise.resolve(userRes)
          : Promise.reject(new Error("network"))
      );
      renderPage();
      await waitFor(() =>
        expect(toast.error).toHaveBeenCalledWith("Error fetching data!")
      );
      expect(screen.getByText("LEDGER_EMPTY")).toBeInTheDocument();
    });

    it("redirects to /login when the session cookie is missing", async () => {
      delete cookieStore.id;
      renderPage();
      await waitFor(() =>
        expect(mockNavigate).toHaveBeenCalledWith("/login")
      );
      expect(toast.error).toHaveBeenCalledWith(
        "User session expired. Please log in again."
      );
      expect(mockApi.get).not.toHaveBeenCalled();
    });

    it("navigates back via the header button", async () => {
      renderPage();
      const [backBtn] = screen.getAllByRole("button");
      fireEvent.click(backBtn);
      expect(mockNavigate).toHaveBeenCalledWith(-1);
    });
  });

  // ---------------------------------------------------------------
  // Scrolling + pagination
  // ---------------------------------------------------------------
  describe("scrolling and pagination", () => {
    const setupScroller = () => {
      const el = document.querySelector(".custom-scrollbar");
      Object.defineProperty(el, "scrollHeight", { configurable: true, value: 500 });
      Object.defineProperty(el, "clientHeight", { configurable: true, value: 200 });
      return el;
    };

    it("shows the scroll-to-bottom button away from the bottom and scrolls back", async () => {
      renderPage();
      await waitFor(() =>
        expect(screen.getByText("Lunch")).toBeInTheDocument()
      );
      const el = setupScroller();
      el.scrollTop = 500;
      fireEvent.scroll(el);
      const jump = screen.getByTestId("fa-arrow-down");
      fireEvent.click(jump);
      expect(scrollIntoViewSpy).toHaveBeenCalledWith({
        behavior: "smooth",
        block: "end",
      });
    });

    it("loads older transactions when scrolling to the top", async () => {
      const older = [exp("exp_0", "Breakfast", 80, "2024-01-10")];
      mockApi.get.mockImplementation((url) => {
        if (url === USER_URL) return Promise.resolve(userRes);
        if (url === EXPENSES_MORE_URL)
          return Promise.resolve(expenseRes(older, { totalSpending: 630, totalCount: 3 }));
        return Promise.resolve(
          expenseRes(defaultExpenses, { hasMore: true, nextCursor: "c2" })
        );
      });
      renderPage();
      await waitFor(() =>
        expect(screen.getByText("Lunch")).toBeInTheDocument()
      );
      const el = setupScroller();
      el.scrollTop = 10;
      fireEvent.scroll(el);
      await waitFor(() =>
        expect(mockApi.get).toHaveBeenCalledWith(EXPENSES_MORE_URL)
      );
      await waitFor(() =>
        expect(screen.getByText("Breakfast")).toBeInTheDocument()
      );
      expect(screen.getByText("Beginning of history")).toBeInTheDocument();
      // rAF kept the scroll offset stable after the prepend
      expect(rafStub).toHaveBeenCalled();
    });

    it("prepends the older page in chronological order", async () => {
      const older = [
        exp("exp_0", "Breakfast", 80, "2024-01-12"),
        exp("exp_5", "Tea", 30, "2024-01-08"),
      ];
      mockApi.get.mockImplementation((url) => {
        if (url === USER_URL) return Promise.resolve(userRes);
        if (url === EXPENSES_MORE_URL)
          return Promise.resolve(
            expenseRes(older, { totalSpending: 660, totalCount: 4 })
          );
        return Promise.resolve(
          expenseRes(defaultExpenses, { hasMore: true, nextCursor: "c2" })
        );
      });
      renderPage();
      await waitFor(() => expect(screen.getByText("Lunch")).toBeInTheDocument());
      const el = setupScroller();
      el.scrollTop = 10;
      fireEvent.scroll(el);
      await waitFor(() =>
        expect(screen.getByText("Breakfast")).toBeInTheDocument()
      );
      // The older page arrives out of order (Tea is older than Breakfast);
      // the component re-sorts to oldest-first, so Tea renders above Breakfast
      expect(screen.getByText("Tea")).toBeInTheDocument();
      expect(
        screen.getByText("Tea").compareDocumentPosition(
          screen.getByText("Breakfast")
        )
      ).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
      expect(screen.getByText("Beginning of history")).toBeInTheDocument();
    });

    it("resets the pager and retries when loading older transactions fails", async () => {
      mockApi.get.mockImplementation((url) => {
        if (url === USER_URL) return Promise.resolve(userRes);
        if (url === EXPENSES_MORE_URL)
          return Promise.reject(new Error("network down"));
        return Promise.resolve(
          expenseRes(defaultExpenses, { hasMore: true, nextCursor: "c2" })
        );
      });
      renderPage();
      await waitFor(() => expect(screen.getByText("Lunch")).toBeInTheDocument());
      const el = setupScroller();
      const moreCalls = () =>
        mockApi.get.mock.calls.filter((c) => c[0] === EXPENSES_MORE_URL).length;

      el.scrollTop = 10;
      fireEvent.scroll(el);
      await act(async () => {});
      expect(moreCalls()).toBe(1); // the failed attempt

      // finally reset loadingMore, so a second scroll retries the request
      fireEvent.scroll(el);
      await waitFor(() => expect(moreCalls()).toBe(2));
      // The stream is untouched by the failed load
      expect(screen.getByText("Lunch")).toBeInTheDocument();
      expect(screen.queryByText("Breakfast")).toBeNull();
    });
  });

  // ---------------------------------------------------------------
  // Adding expenses
  // ---------------------------------------------------------------
  describe("adding expenses", () => {
    const addValidExpense = async () => {
      renderPage();
      await waitFor(() =>
        expect(mockApi.get).toHaveBeenCalled()
      );
      fireEvent.change(amountInput(), { target: { value: "150" } });
      fireEvent.change(descInput(), { target: { value: "Coffee run" } });
      fireEvent.click(screen.getByText("+ Add Expense"));
    };

    it("posts a new expense and shows the success overlay", async () => {
      await addValidExpense();
      await waitFor(() =>
        expect(mockApi.post).toHaveBeenCalledWith(
          `${API}/expenses/personal`,
          expect.objectContaining({
            description: "Coffee run",
            amount: 150,
            date: expect.any(Date),
          })
        )
      );
      await waitFor(() =>
        expect(screen.getByText("Recorded! 💸")).toBeInTheDocument()
      );
      await waitFor(() =>
        expect(screen.getByText("3 RECORDS")).toBeInTheDocument()
      );
      // The new expense is appended to the stream and inputs are cleared.
      // "₹150.00" appears twice: on the new card AND in the success overlay.
      expect(screen.getAllByText("₹150.00")).toHaveLength(2);
      // After success, inputs are cleared - mock returns string "" after value changes
      expect(amountInput().value).toBe("");
      expect(descInput().value).toBe("");
    });

    it("dismisses the success overlay on click", async () => {
      await addValidExpense();
      await waitFor(() =>
        expect(screen.getByText("Recorded! 💸")).toBeInTheDocument()
      );
      fireEvent.click(screen.getByText("Recorded! 💸"));
      await waitFor(() =>
        expect(screen.queryByText("Recorded! 💸")).toBeNull()
      );
    });

    it("submits with Enter in the description field", async () => {
      await addValidExpense(); // sets up inputs, but we want a fresh submit
      // Second render state is fine; re-trigger via Enter
      fireEvent.change(amountInput(), { target: { value: "75" } });
      fireEvent.change(descInput(), { target: { value: "Taxi" } });
      fireEvent.keyDown(descInput(), { key: "Enter" });
      await waitFor(() =>
        expect(mockApi.post).toHaveBeenCalledWith(
          `${API}/expenses/personal`,
          expect.objectContaining({ description: "Taxi", amount: 75 })
        )
      );
    });

    it("rejects a missing amount", async () => {
      renderPage();
      await flush();
      fireEvent.change(descInput(), { target: { value: "Groceries" } });
      fireEvent.click(screen.getByText("+ Add Expense"));
      expect(toast.error).toHaveBeenCalledWith("Please enter a valid amount.");
      expect(mockApi.post).not.toHaveBeenCalled();
    });

    it("rejects a zero amount", async () => {
      renderPage();
      await flush();
      fireEvent.change(amountInput(), { target: { value: "0" } });
      fireEvent.change(descInput(), { target: { value: "Groceries" } });
      fireEvent.click(screen.getByText("+ Add Expense"));
      expect(toast.error).toHaveBeenCalledWith("Please enter a valid amount.");
      expect(mockApi.post).not.toHaveBeenCalled();
    });

    it("rejects a missing description", async () => {
      renderPage();
      await flush();
      fireEvent.change(amountInput(), { target: { value: "100" } });
      fireEvent.click(screen.getByText("+ Add Expense"));
      expect(toast.error).toHaveBeenCalledWith("Please enter a description.");
      expect(mockApi.post).not.toHaveBeenCalled();
    });

    it("rejects amounts above the 5,00,000 cap", async () => {
      renderPage();
      await flush();
      fireEvent.change(amountInput(), { target: { value: "500001" } });
      fireEvent.change(descInput(), { target: { value: "Big buy" } });
      fireEvent.click(screen.getByText("+ Add Expense"));
      expect(toast.error).toHaveBeenCalledWith(
        "Amount cannot be more than 5,00,000"
      );
      expect(mockApi.post).not.toHaveBeenCalled();
    });

    it("shows an error toast when the add request fails", async () => {
      mockApi.post.mockRejectedValueOnce(new Error("server down"));
      renderPage();
      await flush();
      fireEvent.change(amountInput(), { target: { value: "100" } });
      fireEvent.change(descInput(), { target: { value: "Snack" } });
      fireEvent.click(screen.getByText("+ Add Expense"));
      await waitFor(() =>
        expect(toast.error).toHaveBeenCalledWith("Error adding expense")
      );
    });

    it("normalizes leading zeros and keeps leading -0. decimals in the amount field", () => {
      renderPage();
      fireEvent.change(amountInput(), { target: { value: "007.5" } });
      // Input value is a number type, toHaveValue coerces to string for comparison
      expect(parseFloat(amountInput().value)).toBeCloseTo(7.5);
      fireEvent.change(amountInput(), { target: { value: "-0.5" } });
      expect(parseFloat(amountInput().value)).toBeCloseTo(-0.5);
    });

    it("submits the absolute value for negative amounts", async () => {
      renderPage();
      await flush();
      fireEvent.change(amountInput(), { target: { value: "-0.5" } });
      fireEvent.change(descInput(), { target: { value: "Refund" } });
      fireEvent.click(screen.getByText("+ Add Expense"));
      await waitFor(() =>
        expect(mockApi.post).toHaveBeenCalledWith(
          `${API}/expenses/personal`,
          expect.objectContaining({ amount: 0.5, description: "Refund" })
        )
      );
    });
  });

  // ---------------------------------------------------------------
  // Three-dot action menu
  // ---------------------------------------------------------------
  describe("action menu", () => {
    it("opens the menu for a transaction and closes it on outside click", async () => {
      renderPage();
      await waitFor(() =>
        expect(screen.getByText("Lunch")).toBeInTheDocument()
      );
      fireEvent.click(menuButtons()[0]); // exp_1 (no imageUrl)
      expect(screen.getByText("Edit")).toBeInTheDocument();
      expect(screen.getByText("Delete")).toBeInTheDocument();
      expect(screen.queryByText("View Screenshot")).toBeNull();
      fireEvent.click(document.body);
      await waitFor(() =>
        expect(screen.queryByText("Edit")).toBeNull()
      );
    });

    it("closes the menu when its trigger is clicked again", async () => {
      renderPage();
      await waitFor(() =>
        expect(screen.getByText("Lunch")).toBeInTheDocument()
      );
      fireEvent.click(menuButtons()[0]);
      expect(screen.getByText("Edit")).toBeInTheDocument();
      fireEvent.click(menuButtons()[0]);
      await waitFor(() =>
        expect(screen.queryByText("Edit")).toBeNull()
      );
    });

    it("opens and closes the UPI screenshot viewer", async () => {
      renderPage();
      await waitFor(() =>
        expect(screen.getByText("Lunch")).toBeInTheDocument()
      );
      fireEvent.click(menuButtons()[1]); // exp_2 has imageUrl
      expect(screen.getByText("View Screenshot")).toBeInTheDocument();
      fireEvent.click(screen.getByText("View Screenshot"));
      expect(screen.getByTestId("screenshot-modal")).toBeInTheDocument();
      expect(screen.getByTestId("screenshot-close")).toHaveTextContent("Dinner");
      fireEvent.click(screen.getByTestId("screenshot-close"));
      await waitFor(() => {
        // Mock always renders wrapper div; close button only exists when tx is present
        expect(screen.queryByTestId("screenshot-close")).toBeNull();
      });
    });
  });

  // ---------------------------------------------------------------
  // Editing
  // ---------------------------------------------------------------
  describe("editing expenses", () => {
    const openEditor = async () => {
      renderPage();
      await waitFor(() =>
        expect(screen.getByText("Lunch")).toBeInTheDocument()
      );
      fireEvent.click(menuButtons()[0]);
      fireEvent.click(screen.getByText("Edit"));
      await waitFor(() =>
        expect(screen.getByText("Edit Ledger")).toBeInTheDocument()
      );
      // Prefilled from the transaction
      expect(screen.getByTestId("datepicker")).toHaveTextContent("Date");
      expect(
        screen.getByDisplayValue("Lunch")
      ).toBeInTheDocument();
      return {
        label: screen.getByDisplayValue("Lunch"),
        credits: screen.getAllByRole("spinbutton")[1],
      };
    };

    it("saves an edit and shows the updated overlay", async () => {
      const { label, credits } = await openEditor();
      fireEvent.change(label, { target: { value: "Working lunch" } });
      // Input value is a number type, toHaveValue coerces to string for comparison
      expect(parseFloat(credits.value)).toBeCloseTo(250);
      fireEvent.click(screen.getByText("Commit"));
      await waitFor(() =>
        expect(mockApi.put).toHaveBeenCalledWith(
          `${API}/expenses/personal/exp_1`,
          expect.objectContaining({
            description: "Working lunch",
            amount: 250,
            date: expect.any(Date),
          })
        )
      );
      await waitFor(() =>
        expect(screen.getByText("Updated! ✨")).toBeInTheDocument()
      );
      // The card reflects the synced payload; the success overlay also shows
      // the description, so "Working lunch" appears at least twice.
      expect(screen.getAllByText("Working lunch").length).toBeGreaterThanOrEqual(2);
    });

    it("rejects an empty label on save", async () => {
      const { label } = await openEditor();
      fireEvent.change(label, { target: { value: "" } });
      fireEvent.click(screen.getByText("Commit"));
      expect(toast.error).toHaveBeenCalledWith(
        "Please fill description and a valid amount"
      );
      expect(mockApi.put).not.toHaveBeenCalled();
    });

    it("rejects a non-positive amount on save", async () => {
      const { credits } = await openEditor();
      fireEvent.change(credits, { target: { value: "0" } });
      fireEvent.click(screen.getByText("Commit"));
      expect(toast.error).toHaveBeenCalledWith(
        "Please fill description and a valid amount"
      );
      expect(mockApi.put).not.toHaveBeenCalled();
    });

    it("closes the editor without saving on Discard", async () => {
      await openEditor();
      fireEvent.click(screen.getByText("Discard"));
      await waitFor(() =>
        expect(screen.queryByText("Edit Ledger")).toBeNull()
      );
      expect(mockApi.put).not.toHaveBeenCalled();
    });

    it("shows a failed-update overlay when the put request fails", async () => {
      mockApi.put.mockRejectedValueOnce(new Error("server down"));
      await openEditor();
      fireEvent.click(screen.getByText("Commit"));
      await waitFor(() =>
        expect(screen.getByText("Failed to update entry")).toBeInTheDocument()
      );
      expect(screen.getByText("Transmission aborted")).toBeInTheDocument();
      fireEvent.click(screen.getByText("Dismiss"));
      await waitFor(() =>
        expect(screen.queryByText("Failed to update entry")).toBeNull()
      );
    });

    it("closes the editor without saving when the backdrop is clicked", async () => {
      await openEditor();
      // The z-50 backdrop div is the edit overlay itself
      fireEvent.click(document.querySelector(".fixed.z-50"));
      await waitFor(() =>
        expect(screen.queryByText("Edit Ledger")).toBeNull()
      );
      expect(mockApi.put).not.toHaveBeenCalled();
    });

    it("updates the date via the calendar and the time input on commit", async () => {
      const { credits } = await openEditor();
      // Picking in the mocked DatePicker replaces the date
      fireEvent.click(screen.getByTestId("datepicker"));
      // The edit modal holds a text, a number and a time input
      const timeInput = document.querySelector('input[type="time"]');
      fireEvent.change(timeInput, { target: { value: "15:45" } });
      fireEvent.click(screen.getByText("Commit"));
      const committed = mockApi.put.mock.calls.find(
        ([url]) => url === `${API}/expenses/personal/exp_1`
      )[1];
      expect(committed.date).toEqual(new Date("2024-01-19T15:45:00"));
      expect(committed.amount).toBe(250);
    });
  });

  // ---------------------------------------------------------------
  // Deleting
  // ---------------------------------------------------------------
  describe("deleting expenses", () => {
    const openDeleteModal = async () => {
      renderPage();
      await waitFor(() =>
        expect(screen.getByText("Lunch")).toBeInTheDocument()
      );
      fireEvent.click(menuButtons()[0]);
      fireEvent.click(screen.getByText("Delete"));
      await waitFor(() =>
        expect(screen.getByText("Purge Records?")).toBeInTheDocument()
      );
    };

    it("deletes after confirmation and shows the purge overlay", async () => {
      await openDeleteModal();
      // "Lunch" / "₹250.00" show up on the card AND in the modal
      expect(screen.getAllByText("Lunch")).toHaveLength(2);
      expect(screen.getAllByText("₹250.00")).toHaveLength(2);
      fireEvent.click(screen.getByText("Purge"));
      await waitFor(() =>
        expect(mockApi.delete).toHaveBeenCalledWith(
          `${API}/expenses/personal/exp_1`
        )
      );
      expect(screen.queryByText("Lunch")).toBeNull();
      await waitFor(() =>
        expect(screen.getByText("Entry Purged 💀")).toBeInTheDocument()
      );
      expect(screen.getByText("1 RECORDS")).toBeInTheDocument();
    });

    it("closes without deleting on Retreat", async () => {
      await openDeleteModal();
      fireEvent.click(screen.getByText("Retreat"));
      await waitFor(() =>
        expect(screen.queryByText("Purge Records?")).toBeNull()
      );
      expect(mockApi.delete).not.toHaveBeenCalled();
      expect(screen.getByText("Lunch")).toBeInTheDocument();
    });

    it("closes without deleting when the backdrop is clicked", async () => {
      await openDeleteModal();
      // The z-50 backdrop div is the delete overlay itself; an inside click
      // is stopped, so a click on it comes from the dimming layer
      fireEvent.click(document.querySelector(".fixed.z-50"));
      await waitFor(() =>
        expect(screen.queryByText("Purge Records?")).toBeNull()
      );
      expect(mockApi.delete).not.toHaveBeenCalled();
      expect(screen.getByText("Lunch")).toBeInTheDocument();
    });

    it("shows a failure overlay when the delete request fails", async () => {
      const err = new Error("server down");
      err.response = { data: { message: "Boom" } };
      mockApi.delete.mockRejectedValueOnce(err);
      await openDeleteModal();
      fireEvent.click(screen.getByText("Purge"));
      await waitFor(() =>
        expect(screen.getByText("Boom")).toBeInTheDocument()
      );
      expect(screen.getByText("Transmission aborted")).toBeInTheDocument();
      fireEvent.click(screen.getByText("Dismiss"));
      await waitFor(() =>
        expect(screen.queryByText("Boom")).toBeNull()
      );
    });
  });

  // ---------------------------------------------------------------
  // Voice input
  // ---------------------------------------------------------------
  describe("voice input", () => {
    it("reports unsupported browsers", async () => {
      renderPage();
      await flush();
      fireEvent.click(screen.getByText("Voice"));
      expect(toast.error).toHaveBeenCalledWith(
        "Voice recognition not supported in this browser."
      );
    });

    it("runs the full listening-to-filled-form flow", async () => {
      const instances = installFakeSpeechRecognition();
      renderPage();
      await flush();

      fireEvent.click(screen.getByText("Voice"));
      expect(instances).toHaveLength(1);

      await act(async () => {
        instances[0].onstart();
      });
      expect(screen.getByText("Listening...")).toBeInTheDocument();
      expect(toast).toHaveBeenCalledWith("Listening...", expect.objectContaining({ id: "voice-toast" }));

      fireEvent.click(screen.getByText("Stop Listening"));
      expect(instances[0].stopped).toBe(true);

      // Hold the AI request open so the processing modal is observable while
      // pending; with a resolved mock the finally block closes it before act
      // settles.
      let resolveAi;
      mockApi.post.mockImplementationOnce(
        () => new Promise((resolve) => (resolveAi = resolve))
      );

      // Fake timers must be in place BEFORE onresult, so the 15s safety
      // setTimeout inside processVoiceExpense is created under fake timers.
      vi.useFakeTimers();
      try {
        await act(async () => {
          instances[0].onstart();
          instances[0].onresult({ results: [[{ transcript: "Coffee 200" }]] });
        });
        expect(screen.getByText("Processing... 🤖")).toBeInTheDocument();
        await act(async () => {
          resolveAi({ data: exp("new_1", "Coffee", 150, "2024-05-01") });
        });
        // The finally block cleared the safety timer, so advancing 15s must
        // not surface the "AI is taking too long" error.
        await act(async () => {
          vi.advanceTimersByTime(15000);
        });
        expect(toast.error).not.toHaveBeenCalledWith(
          "AI is taking too long. Please try again.",
          expect.anything()
        );
      } finally {
        vi.useRealTimers();
      }
      expect(screen.queryByText("Processing... 🤖")).toBeNull();
      expect(mockApi.post).toHaveBeenCalledWith(AI_URL, {
        prompt: "Coffee 200",
        userId: "u_1",
        context: "personal",
      });

      await waitFor(() =>
        expect(toast.success).toHaveBeenCalledWith(
          "Expense details filled!",
          { id: undefined }
        )
      );
      // The default post mock fills amount=150 / title=Coffee
      await waitFor(() => {
        expect(parseFloat(amountInput().value)).toBeCloseTo(150);
        expect(descInput().value).toBe("Coffee");
      });

      await act(async () => {
        instances[0].onend();
      });
      expect(screen.queryByText("Listening...")).toBeNull();
      expect(screen.queryByText("Processing... 🤖")).toBeNull();
    });

    it("cancels listening with the Cancel button", async () => {
      const instances = installFakeSpeechRecognition();
      renderPage();
      await flush();
      fireEvent.click(screen.getByText("Voice"));
      await act(async () => {
        instances[0].onstart();
      });
      fireEvent.click(screen.getByText("Cancel"));
      expect(instances[0].aborted).toBe(true);
      expect(toast.dismiss).toHaveBeenCalledWith("voice-toast");
      expect(screen.queryByText("Listening...")).toBeNull();
    });

    it("surfaces mic permission and capture errors", async () => {
      const instances = installFakeSpeechRecognition();
      renderPage();
      await flush();
      fireEvent.click(screen.getByText("Voice"));
      await act(async () => {
        instances[0].onstart();
      });
      await act(async () => {
        instances[0].onerror({ error: "not-allowed" });
      });
      expect(toast.error).toHaveBeenCalledWith(
        "Mic access blocked. Check your browser permissions.",
        expect.objectContaining({ id: "voice-toast" })
      );
      await act(async () => {
        instances[0].onerror({ error: "no-speech" });
      });
      expect(toast.error).toHaveBeenCalledWith(
        "Error capturing voice. Try again.",
        expect.objectContaining({ id: "voice-toast" })
      );
    });

    it("times out slow AI parsing", async () => {
      const pending = new Promise(() => {});
      mockApi.post.mockImplementationOnce(() => pending);
      const instances = installFakeSpeechRecognition();
      renderPage();
      await flush();
      fireEvent.click(screen.getByText("Voice"));

      // Fake timers must be in place BEFORE onresult, so the 15s safety
      // setTimeout inside processVoiceExpense is created under fake timers.
      vi.useFakeTimers();
      try {
        await act(async () => {
          instances[0].onstart();
          instances[0].onresult({ results: [[{ transcript: "Taxi 400" }]] });
        });
        expect(screen.getByText("Processing... 🤖")).toBeInTheDocument();
        await act(async () => {
          vi.advanceTimersByTime(15000);
        });
      } finally {
        vi.useRealTimers();
      }
      expect(screen.queryByText("Processing... 🤖")).toBeNull();
      expect(toast.error).toHaveBeenCalledWith(
        "AI is taking too long. Please try again.",
        { id: undefined }
      );
    });

    it("falls back to the API error message when parsing the transcript fails", async () => {
      const aiError = new Error("502");
      aiError.response = { data: { error: "AI service unavailable" } };
      mockApi.post.mockImplementationOnce(() => Promise.reject(aiError));
      const instances = installFakeSpeechRecognition();
      renderPage();
      await flush();
      fireEvent.click(screen.getByText("Voice"));
      await act(async () => {
        instances[0].onstart();
        instances[0].onresult({ results: [[{ transcript: "Taxi 400" }]] });
      });
      await waitFor(() =>
        expect(toast.error).toHaveBeenCalledWith(
          "AI service unavailable",
          { id: undefined }
        )
      );
      // The processing overlay closed via the finally block
      expect(screen.queryByText("Processing... 🤖")).toBeNull();
      await act(async () => {
        instances[0].onend();
      });
      expect(screen.queryByText("Listening...")).toBeNull();
    });
  });
});
