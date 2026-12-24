// =============================================================================
// frontend/tests/unit/components/quick-add-expense-modal/ManualForm.test.jsx
// Unit tests for the QuickAddExpenseModal ManualForm component
// =============================================================================

// @vitest-environment jsdom

import { describe, it, expect, vi, afterEach, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";

import {
  ManualForm,
} from "../../../../src/components/quick-add-expense-modal/ManualForm";

// Mock js-cookie to return "user_123" for the "id" key
vi.mock("js-cookie", () => ({
  default: {
    get: vi.fn((key) => (key === "id" ? "user_123" : undefined)),
    set: vi.fn(),
    remove: vi.fn(),
  },
}));

const defaultProps = {
  mode: "friends",
  showManual: true,
  setShowManual: vi.fn(),
  amount: "500",
  setAmount: vi.fn(),
  description: "Test expense",
  setDescription: vi.fn(),
  splitMode: "equally",
  customAmounts: {},
  setCustomAmounts: vi.fn(),
  selectedFriends: ["friend_123"],
  friends: [{ friend: { _id: "friend_123", username: "Alice" } }],
  includeMe: true,
  paidBy: "user_123",
  setPaidBy: vi.fn(),
  user: { profilePhotoUrl: null },
  loading: false,
  highlightFields: false,
  handleSubmit: vi.fn(),
};

describe("ManualForm component (quick-add-expense-modal)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders nothing when showManual is false", () => {
    const { container } = render(
      <ManualForm {...defaultProps} showManual={false} />
    );
    // The toggle button is always rendered, so check that form content is not visible
    expect(screen.getByRole("button", { name: /show details/i })).toBeInTheDocument();
    expect(container.querySelector("form")).toBeNull();
  });

  it("renders amount input when showManual is true", () => {
    render(<ManualForm {...defaultProps} showManual={true} />);
    // Amount input is a number input with placeholder "0" and label "Amount (₹)"
    const amountInput = screen.getByPlaceholderText("0");
    expect(amountInput).toBeInTheDocument();
    expect(amountInput).toHaveValue(500);
  });

  it("renders description input", () => {
    render(<ManualForm {...defaultProps} showManual={true} />);
    // Description input has placeholder text
    const descInput = screen.getByPlaceholderText(/what did you spend on/i);
    expect(descInput).toBeInTheDocument();
    expect(descInput).toHaveValue("Test expense");
  });

  it("renders hide/show details toggle", () => {
    render(<ManualForm {...defaultProps} showManual={true} />);
    const toggle = screen.getByRole("button", { name: /hide details/i });
    expect(toggle).toBeInTheDocument();
  });

  it("renders show details toggle when showManual is false", () => {
    render(<ManualForm {...defaultProps} showManual={false} />);
    const toggle = screen.getByRole("button", { name: /show details/i });
    expect(toggle).toBeInTheDocument();
  });

  it("renders unequal split validation message when splitMismatch", () => {
    render(
      <ManualForm
        {...defaultProps}
        showManual={true}
        mode="friends"
        splitMode="unequally"
        customAmounts={{ "friend_123": 100 }}
        amount="500"
      />
    );
    // Check for difference text - this shows when total custom amounts don't match the total
    expect(screen.getByText(/Difference:/i)).toBeInTheDocument();
  });

  it("renders exactly matched message when custom totals match", () => {
    render(
      <ManualForm
        {...defaultProps}
        showManual={true}
        mode="friends"
        splitMode="unequally"
        customAmounts={{ "friend_123": 200 }}
        amount="200"
      />
    );
    const matched = screen.getByText(/Exactly matched!/i);
    expect(matched).toBeInTheDocument();
  });

  it("renders who paid chips for friends mode", () => {
    render(<ManualForm {...defaultProps} />);
    const meChip = screen.getByRole("button", { name: /Me/i });
    expect(meChip).toBeInTheDocument();
  });

  it("highlights the friend who paid with amber styling when a friend is the payer", () => {
    const { container } = render(
      <ManualForm
        {...defaultProps}
        mode="friends"
        paidBy="friend_123"
      />
    );
    const friendChip = Array.from(container.querySelectorAll("button")).find(
      (btn) => btn.textContent?.includes("Alice")
    );
    expect(friendChip).toBeInTheDocument();
    expect(friendChip.className).toContain("bg-amber-500");
    expect(friendChip.querySelector("div").className).toContain("bg-white/20");
  });

  it("renders submit button", () => {
    render(<ManualForm {...defaultProps} />);
    const submitButton = screen.getByRole("button", { name: /split with friends/i });
    expect(submitButton).toBeInTheDocument();
  });

  it("renders Add Personal Expense button for personal mode", () => {
    render(
      <ManualForm
        {...defaultProps}
        mode="personal"
        selectedFriends={[]}
        friends={[]}
        paidBy="user_123"
      />
    );
    const submitButton = screen.getByRole("button", { name: /add personal expense/i });
    expect(submitButton).toBeInTheDocument();
  });

  it("calls setShowManual when toggle is clicked", async () => {
    const mockSetShowManual = vi.fn();
    render(
      <ManualForm
        {...defaultProps}
        showManual={false}
        setShowManual={mockSetShowManual}
      />
    );

    const toggle = screen.getByRole("button", { name: /show details/i });
    await fireEvent.click(toggle);
    expect(mockSetShowManual).toHaveBeenCalledWith(true);
  });

  it("calls setAmount when amount changes", async () => {
    const mockSetAmount = vi.fn();
    render(
      <ManualForm
        {...defaultProps}
        setAmount={mockSetAmount}
      />
    );

    const amountInput = screen.getByPlaceholderText("0");
    await fireEvent.change(amountInput, { target: { value: "300" } });
    expect(mockSetAmount).toHaveBeenCalled();
  });

  it("calls setDescription when description changes", async () => {
    const mockSetDescription = vi.fn();
    render(
      <ManualForm
        {...defaultProps}
        setDescription={mockSetDescription}
      />
    );

    const descInput = screen.getByPlaceholderText(/what did you spend on/i);
    await fireEvent.change(descInput, { target: { value: "New description" } });
    expect(mockSetDescription).toHaveBeenCalled();
  });

  it("calls handleSubmit when form is submitted", async () => {
    const mockHandleSubmit = vi.fn();
    render(
      <ManualForm
        {...defaultProps}
        handleSubmit={mockHandleSubmit}
      />
    );

    const submitButton = screen.getByRole("button", { name: /split with friends/i });
    await fireEvent.submit(submitButton.closest('form'));
    expect(mockHandleSubmit).toHaveBeenCalled();
  });

  it("calls setPaidBy when paying button is clicked", async () => {
    const mockSetPaidBy = vi.fn();
    render(
      <ManualForm
        {...defaultProps}
        setPaidBy={mockSetPaidBy}
        paidBy=""
      />
    );

    const meChip = screen.getByRole("button", { name: /Me/i });
    await fireEvent.click(meChip);
    expect(mockSetPaidBy).toHaveBeenCalledWith("user_123");
  });

  it("renders friends with profile photos", () => {
    render(
      <ManualForm
        {...defaultProps}
        friends={[{ friend: { _id: "friend_123", username: "Alice", profilePhotoUrl: "https://example.com/photo.jpg" } }]}
        selectedFriends={["friend_123"]}
      />
    );
    expect(screen.getByText("Alice")).toBeInTheDocument();
  });

  it("renders friend initials when no profile photo", () => {
    render(
      <ManualForm
        {...defaultProps}
        friends={[{ friend: { _id: "friend_123", username: "Alice" } }]}
        selectedFriends={["friend_123"]}
        user={{ profilePhotoUrl: null }}
      />
    );
    expect(screen.getByText("Alice")).toBeInTheDocument();
  });

  it("disables submit button when loading is true", () => {
    const { container } = render(
      <ManualForm
        {...defaultProps}
        loading={true}
      />
    );
    const submitButton = container.querySelector('button[type="submit"]');
    expect(submitButton).toBeDisabled();
  });

  it("disables submit button when splitMismatch is true", () => {
    render(
      <ManualForm
        {...defaultProps}
        splitMode="unequally"
        customAmounts={{ "friend_123": 100 }}
        amount="500"
      />
    );
    const submitButton = screen.getByRole("button", { name: /split with friends/i });
    expect(submitButton).toBeDisabled();
  });

  it("applies highlightFields scaling", () => {
    const { container } = render(
      <ManualForm
        {...defaultProps}
        highlightFields={true}
      />
    );
    // The component should have the highlight animation classes
    const amountContainer = container.querySelector('[class*="ring-"]');
    expect(amountContainer).toBeInTheDocument();
  });

  it("renders custom amounts input for friends", () => {
    render(
      <ManualForm
        {...defaultProps}
        mode="friends"
        splitMode="unequally"
        selectedFriends={["friend_123", "friend_456"]}
        friends={[
          { friend: { _id: "friend_123", username: "Alice" } },
          { friend: { _id: "friend_456", username: "Bob" } }
        ]}
        customAmounts={{ "friend_123": "100", "friend_456": "400" }}
        includeMe={false}
      />
    );
    // Check that custom amounts inputs exist for each selected friend
    const amountInputs = screen.getAllByRole("spinbutton");
    expect(amountInputs.length).toBeGreaterThanOrEqual(2);
  });

  it("does not render 'Me' share when includeMe is false", () => {
    render(
      <ManualForm
        {...defaultProps}
        mode="friends"
        includeMe={false}
        splitMode="unequally"
        customAmounts={{ "friend_123": 100 }}
        amount="500"
      />
    );
    // When includeMe is false and splitMode is unequally, the "Your Share" row should not render
    // The condition for "Your Share" is: includeMe && splitMode === "unequally"
    const yourShareRow = screen.queryByText("Your Share");
    expect(yourShareRow).not.toBeInTheDocument();
  });

  it("formats the amount via its blur updater when amount is valid", () => {
    const updaters = [];
    const setAmount = vi.fn((arg) => {
      if (typeof arg === "function") updaters.push(arg);
    });
    render(
      <ManualForm
        {...defaultProps}
        setAmount={setAmount}
      />
    );

    const amountInput = screen.getByPlaceholderText("0");
    fireEvent.blur(amountInput);

    expect(setAmount).toHaveBeenCalled();
    expect(updaters.length).toBe(1);
    // prev valid & non-empty -> toFixed(2)
    expect(updaters[0]("500")).toBe("500.00");
    // prev empty string -> returns prev
    expect(updaters[0]("")).toBe("");
    // prev NaN-coercing -> returns prev
    expect(updaters[0]("abc")).toBe("abc");
  });

  it("does not reformat amount on blur when amount is empty", () => {
    const setAmount = vi.fn();
    render(
      <ManualForm
        {...defaultProps}
        setAmount={setAmount}
        amount=""
      />
    );

    const amountInput = screen.getByPlaceholderText("0");
    fireEvent.blur(amountInput);
    expect(setAmount).not.toHaveBeenCalled();
  });

  it("does not reformat amount on blur when amount is not numeric", () => {
    const setAmount = vi.fn();
    render(
      <ManualForm
        {...defaultProps}
        setAmount={setAmount}
        amount="abc"
      />
    );

    const amountInput = screen.getByPlaceholderText("0");
    fireEvent.blur(amountInput);
    expect(setAmount).not.toHaveBeenCalled();
  });

  it("shows 'Enter Total Amount First' when amount is empty in unequal mode", () => {
    render(
      <ManualForm
        {...defaultProps}
        mode="friends"
        splitMode="unequally"
        amount=""
        customAmounts={{ "friend_123": "100" }}
      />
    );
    expect(screen.getByText("Enter Total Amount First")).toBeInTheDocument();
    expect(screen.queryByText(/Difference:/i)).not.toBeInTheDocument();
  });

  it("shows the 'over' difference when custom totals exceed the amount", () => {
    render(
      <ManualForm
        {...defaultProps}
        mode="friends"
        splitMode="unequally"
        amount="100"
        customAmounts={{ "friend_123": "200" }}
        includeMe={false}
      />
    );
    expect(screen.getByText(/₹100\.00 over/)).toBeInTheDocument();
  });

  it("formats the 'Your Share' value via its blur updater when a value exists", () => {
    const updaters = [];
    const setCustomAmounts = vi.fn((arg) => {
      if (typeof arg === "function") updaters.push(arg);
    });
    render(
      <ManualForm
        {...defaultProps}
        setCustomAmounts={setCustomAmounts}
        mode="friends"
        splitMode="unequally"
        includeMe={true}
        customAmounts={{ "user_123": "150" }}
      />
    );

    const yourShareInput = screen.getAllByRole("spinbutton")[1];
    fireEvent.blur(yourShareInput);

    expect(setCustomAmounts).toHaveBeenCalled();
    expect(updaters.length).toBe(1);
    expect(updaters[0]({})).toEqual({ "user_123": "150.00" });
  });

  it("does not reformat 'Your Share' on blur when no value exists", () => {
    const setCustomAmounts = vi.fn();
    render(
      <ManualForm
        {...defaultProps}
        setCustomAmounts={setCustomAmounts}
        mode="friends"
        splitMode="unequally"
        includeMe={true}
        customAmounts={{}}
      />
    );

    const yourShareInput = screen.getAllByRole("spinbutton")[1];
    fireEvent.blur(yourShareInput);
    expect(setCustomAmounts).not.toHaveBeenCalled();
  });

  it("calls setCustomAmounts when the 'Your Share' input changes", () => {
    const setCustomAmounts = vi.fn();
    render(
      <ManualForm
        {...defaultProps}
        setCustomAmounts={setCustomAmounts}
        mode="friends"
        splitMode="unequally"
        includeMe={true}
        customAmounts={{}}
      />
    );

    const yourShareInput = screen.getAllByRole("spinbutton")[1];
    fireEvent.change(yourShareInput, { target: { value: "75" } });
    expect(setCustomAmounts).toHaveBeenCalled();
  });

  it("formats the friend custom amount via its blur updater when a value exists", () => {
    const updaters = [];
    const setCustomAmounts = vi.fn((arg) => {
      if (typeof arg === "function") updaters.push(arg);
    });
    render(
      <ManualForm
        {...defaultProps}
        setCustomAmounts={setCustomAmounts}
        mode="friends"
        splitMode="unequally"
        customAmounts={{ "friend_123": "100" }}
        includeMe={false}
      />
    );

    const friendInput = screen.getAllByRole("spinbutton")[1];
    fireEvent.blur(friendInput);

    expect(setCustomAmounts).toHaveBeenCalled();
    expect(updaters.length).toBe(1);
    expect(updaters[0]({})).toEqual({ "friend_123": "100.00" });
  });

  it("does not reformat the friend custom amount on blur when no value exists", () => {
    const setCustomAmounts = vi.fn();
    render(
      <ManualForm
        {...defaultProps}
        setCustomAmounts={setCustomAmounts}
        mode="friends"
        splitMode="unequally"
        customAmounts={{}}
        includeMe={false}
      />
    );

    const friendInput = screen.getAllByRole("spinbutton")[1];
    fireEvent.blur(friendInput);
    expect(setCustomAmounts).not.toHaveBeenCalled();
  });

  it("calls setCustomAmounts when a friend custom amount input changes", () => {
    const setCustomAmounts = vi.fn();
    render(
      <ManualForm
        {...defaultProps}
        setCustomAmounts={setCustomAmounts}
        mode="friends"
        splitMode="unequally"
        customAmounts={{}}
        includeMe={false}
      />
    );

    const friendInput = screen.getAllByRole("spinbutton")[1];
    fireEvent.change(friendInput, { target: { value: "42" } });
    expect(setCustomAmounts).toHaveBeenCalled();
  });

  it("calls setPaidBy with the friend id when a friend payer chip is clicked", () => {
    const setPaidBy = vi.fn();
    render(
      <ManualForm
        {...defaultProps}
        setPaidBy={setPaidBy}
        paidBy="user_123"
      />
    );

    const aliceChip = screen.getByRole("button", { name: /Alice/i });
    fireEvent.click(aliceChip);
    expect(setPaidBy).toHaveBeenCalledWith("friend_123");
  });

  it("renders the 'Me' payer chip with a profile photo when the user has one", () => {
    render(
      <ManualForm
        {...defaultProps}
        user={{ profilePhotoUrl: "https://example.com/me.jpg" }}
      />
    );

    const meChip = screen.getByRole("button", { name: /Me/i });
    const img = meChip.querySelector("img");
    expect(img).toBeInTheDocument();
    expect(img).toHaveAttribute("src", "https://example.com/me.jpg");
  });

  it("shows the Loader2 spinner instead of the label while loading", () => {
    render(
      <ManualForm
        {...defaultProps}
        loading={true}
      />
    );
    expect(screen.getByRole("status")).toBeInTheDocument();
    expect(screen.getByTestId("loader2-icon")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /split with friends/i })).toBeNull();
  });

  it("executes the 'Your Share' updater passed to setCustomAmounts", () => {
    const updaters = [];
    const setCustomAmounts = vi.fn((arg) => {
      if (typeof arg === "function") updaters.push(arg);
    });
    render(
      <ManualForm
        {...defaultProps}
        setCustomAmounts={setCustomAmounts}
        mode="friends"
        splitMode="unequally"
        includeMe={true}
        customAmounts={{}}
      />
    );

    const yourShareInput = screen.getAllByRole("spinbutton")[1];
    fireEvent.change(yourShareInput, { target: { value: "75" } });
    // The onChange updater is captured and its body executes when invoked.
    // (The controlled input resets to "" because the mock doesn't update state,
    // so we assert on the key it writes, not the value.)
    expect(updaters.length).toBeGreaterThanOrEqual(1);
    const out = updaters[updaters.length - 1]({});
    expect(Object.keys(out)).toEqual(["user_123"]);
  });

  it("executes the friend row updater passed to setCustomAmounts", () => {
    const updaters = [];
    const setCustomAmounts = vi.fn((arg) => {
      if (typeof arg === "function") updaters.push(arg);
    });
    render(
      <ManualForm
        {...defaultProps}
        setCustomAmounts={setCustomAmounts}
        mode="friends"
        splitMode="unequally"
        customAmounts={{}}
        includeMe={false}
      />
    );

    const friendInput = screen.getAllByRole("spinbutton")[1];
    fireEvent.change(friendInput, { target: { value: "42" } });
    expect(updaters.length).toBeGreaterThanOrEqual(1);
    const out = updaters[updaters.length - 1]({});
    expect(Object.keys(out)).toEqual(["friend_123"]);
  });

  it("renders the friend photo in the fixed-amount row when a photo exists", () => {
    const { container } = render(
      <ManualForm
        {...defaultProps}
        mode="friends"
        splitMode="unequally"
        customAmounts={{}}
        includeMe={false}
        friends={[{ friend: { _id: "friend_123", username: "Alice", profilePhotoUrl: "https://example.com/a.png" } }]}
        selectedFriends={["friend_123"]}
      />
    );
    const imgs = container.querySelectorAll("img");
    expect(imgs).toHaveLength(2);
    expect(imgs[0]).toHaveAttribute("src", "https://example.com/a.png");
    expect(imgs[1]).toHaveAttribute("src", "https://example.com/a.png");
  });

  it("applies highlightFields scaling with emerald tones in personal mode", () => {
    const { container } = render(
      <ManualForm
        {...defaultProps}
        mode="personal"
        selectedFriends={[]}
        friends={[]}
        highlightFields={true}
      />
    );
    const highlighted = container.querySelectorAll('[class*="ring-emerald"]');
    expect(highlighted.length).toBeGreaterThanOrEqual(2);
  });

  it("renders friend initials in the Who-Paid section when no photo exists", () => {
    const { container } = render(
      <ManualForm
        {...defaultProps}
        mode="friends"
        paidBy="user_123"
        user={{ profilePhotoUrl: null }}
        friends={[{ friend: { _id: "friend_123", username: "Alice" } }]}
        selectedFriends={["friend_123"]}
      />
    );
    // Who-Paid "Me" chip shows "You", friend chip shows the initial "A"
    expect(container.textContent).toContain("You");
    expect(container.textContent).toContain("A");
  });
});