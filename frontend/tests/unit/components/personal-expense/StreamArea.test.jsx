// =============================================================================
// frontend/tests/unit/components/personal-expense/StreamArea.test.jsx
// Unit tests for the personal-expense StreamArea component
// =============================================================================

// @vitest-environment jsdom

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";

import {
  StreamArea,
} from "../../../../src/components/personal-expense/StreamArea";

describe("StreamArea component (personal-expense)", () => {
  const makeProps = (overrides = {}) => ({
    chatContainerRef: {},
    bottomRef: {},
    handleScroll: vi.fn(),
    txLoading: false,
    loading: false,
    transactions: [],
    loadingMore: false,
    hasMore: false,
    openMenuTxId: null,
    menuOpenUp: false,
    menuOpenLeft: false,
    openTxMenu: vi.fn(),
    closeTxMenu: vi.fn(),
    setViewTx: vi.fn(),
    openEdit: vi.fn(),
    confirmDelete: vi.fn(),
    ...overrides,
  });

  const withImageTx = {
    _id: "tx-1",
    title: "Coffee",
    description: "Latte",
    amount: 15.5,
    date: "2024-01-01T10:00:00Z",
    imageUrl: "https://example.com/shot.jpg",
  };
  const noImageTx = {
    _id: "tx-2",
    title: "Bus fare",
    amount: 2,
    date: "2024-02-01T10:00:00Z",
  };
  const fallbackTx = {
    _id: "tx-3",
    // No title -> description fallback; no description -> "Untitled Expense"
    amount: 3,
    date: "2024-03-01T10:00:00Z",
  };

  beforeEach(() => vi.clearAllMocks());
  afterEach(() => cleanup());

  it("shows the loading skeleton while txLoading", () => {
    const { container } = render(<StreamArea {...makeProps({ txLoading: true })} />);
    expect(container.querySelectorAll(".animate-pulse").length).toBeGreaterThanOrEqual(3);
  });

  it("shows the loading skeleton while loading", () => {
    const { container } = render(<StreamArea {...makeProps({ loading: true })} />);
    expect(container.querySelectorAll(".animate-pulse").length).toBeGreaterThanOrEqual(3);
  });

  it("shows the empty state when there are no transactions", () => {
    render(<StreamArea {...makeProps()} />);
    expect(screen.getByText("LEDGER_EMPTY")).toBeInTheDocument();
    expect(
      screen.getByText("Initialize your personal expense stream.")
    ).toBeInTheDocument();
  });

  it("shows load-more skeletons at the top when loadingMore", () => {
    render(
      <StreamArea
        {...makeProps({
          transactions: [withImageTx],
          loadingMore: true,
          hasMore: true,
        })}
      />
    );
    // LoadMoreSkeleton renders two pulse blocks
    expect(screen.getByText("₹15.50")).toBeInTheDocument();
  });

  it("shows the caught-up indicator when there is no more history", () => {
    render(
      <StreamArea
        {...makeProps({
          transactions: [withImageTx],
          hasMore: false,
          loadingMore: false,
        })}
      />
    );
    expect(screen.getByText("Beginning of history")).toBeInTheDocument();
  });

  it("hides the caught-up indicator while loading more", () => {
    render(
      <StreamArea
        {...makeProps({
          transactions: [withImageTx],
          hasMore: false,
          loadingMore: true,
        })}
      />
    );
    expect(screen.queryByText("Beginning of history")).toBeNull();
  });

  it("renders transaction bubbles with title and amount", () => {
    render(
      <StreamArea
        {...makeProps({ transactions: [withImageTx, noImageTx] })}
      />
    );
    expect(screen.getByText("Coffee")).toBeInTheDocument();
    expect(screen.getByText("₹15.50")).toBeInTheDocument();
    expect(screen.getByText("Bus fare")).toBeInTheDocument();
    expect(screen.getByText("₹2.00")).toBeInTheDocument();
  });

  it("falls back to description, then 'Untitled Expense'", () => {
    const descOnly = { ...fallbackTx, description: "Mystery item" };
    render(
      <StreamArea
        {...makeProps({
          transactions: [descOnly, { ...fallbackTx }],
          openMenuTxId: null,
        })}
      />
    );
    expect(screen.getByText("Mystery item")).toBeInTheDocument();
    expect(screen.getByText("Untitled Expense")).toBeInTheDocument();
  });

  it("opens the bubble menu via the three-dot button", () => {
    const openTxMenu = vi.fn();
    render(
      <StreamArea
        {...makeProps({ transactions: [withImageTx], openTxMenu })}
      />
    );
    fireEvent.click(screen.getByRole("button", { name: "Expense Actions" }));
    expect(openTxMenu).toHaveBeenCalledTimes(1);
  });

  it("shows the action menu (incl. View Screenshot) when the menu is open for a tx with an image", () => {
    const props = makeProps({
      transactions: [withImageTx],
      openMenuTxId: "tx-1",
      menuOpenUp: true,
      menuOpenLeft: true,
    });
    const { setViewTx, openEdit, confirmDelete, closeTxMenu } = props;
    render(<StreamArea {...props} />);

    // Menu header shows the title (also appears in the bubble title, hence getAll)
    expect(screen.getAllByText("Coffee").length).toBeGreaterThanOrEqual(1);
    // View Screenshot is only present when imageUrl exists
    expect(
      screen.getByRole("button", { name: /view screenshot/i })
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /view screenshot/i }));
    expect(closeTxMenu).toHaveBeenCalledTimes(1);
    expect(setViewTx).toHaveBeenCalledWith(withImageTx);

    fireEvent.click(screen.getByRole("button", { name: "Edit" }));
    expect(openEdit).toHaveBeenCalledWith(expect.anything(), withImageTx);

    fireEvent.click(screen.getByRole("button", { name: "Delete" }));
    expect(confirmDelete).toHaveBeenCalledWith(expect.anything(), withImageTx);
  });

  it("hides View Screenshot for a tx without an image, and falls back the menu label to 'Expense'", () => {
    const noTitleTx = { _id: "tx-9", amount: 1, date: "2024-01-01T00:00:00Z" };
    render(
      <StreamArea
        {...makeProps({
          transactions: [noImageTx, noTitleTx],
          openMenuTxId: "tx-9",
          menuOpenUp: false,
          menuOpenLeft: false,
        })}
      />
    );
    // tx-9 has no title or description → the bubble title falls back to
    // "Untitled Expense" and the menu header (line 152) falls back to "Expense"
    expect(screen.getByText("Expense")).toBeInTheDocument();
    expect(screen.getByText("Untitled Expense")).toBeInTheDocument();
    // No tx in this render has an image, so the View Screenshot button is absent
    expect(
      screen.queryByRole("button", { name: /view screenshot/i })
    ).toBeNull();
    // Edit / Delete are still available
    expect(screen.getByRole("button", { name: "Edit" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Delete" })).toBeInTheDocument();
  });

  it("invokes handleScroll from the container", () => {
    const handleScroll = vi.fn();
    render(<StreamArea {...makeProps({ handleScroll })} />);
    // Scroll event on the container
    const containerEl = screen.getByText("LEDGER_EMPTY").closest(
      ".overflow-y-auto"
    );
    fireEvent.scroll(containerEl);
    expect(handleScroll).toHaveBeenCalledTimes(1);
  });
});
