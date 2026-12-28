// @vitest-environment jsdom

import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

// Render-prop stub state for react-window — hoisted so the factory can use it.
const { mockListChildren } = vi.hoisted(() => ({
  mockListChildren: vi.fn(),
}));

vi.mock("react-window", () => ({
  FixedSizeList: (props) => {
    const items = [];
    for (let i = 0; i < props.itemCount; i += 1) {
      items.push(props.children({ index: i, style: { top: i * props.itemSize } }));
    }
    mockListChildren(props);
    return items;
  },
}));

vi.mock("../../../../src/components/FriendCard", () => ({
  __esModule: true,
  default: (props) => (
    <div data-testid="friend-card" data-index={props.index}>
      <button
        type="button"
        data-testid="delete-friend"
        onClick={props.handleDeleteFriend}
      >
        {props.friend?.username}
      </button>
    </div>
  ),
}));

import FriendsList from "../../../../src/components/all-friends/FriendsList";

const baseFriends = [
  { _id: "1", balance: 100, friend: { _id: "f1", username: "zeta" } },
  { _id: "2", balance: 42, friend: { _id: "f2", username: "bob" } },
];

const renderList = (overrides = {}) =>
  render(
    <FriendsList
      friends={baseFriends}
      sortedFriends={baseFriends}
      searchQuery=""
      handleDeleteFriend={vi.fn()}
      {...overrides}
    />
  );

describe("FriendsList", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("shows the empty state when there are no friends at all", () => {
    renderList({ friends: [], sortedFriends: [] });

    expect(screen.getByText("No friends yet")).toBeInTheDocument();
    expect(mockListChildren).not.toHaveBeenCalled();
  });

  it("shows the no-results state when a search filtered everything out", () => {
    renderList({ sortedFriends: [], searchQuery: "nobody" });

    expect(screen.getByText('No results for "nobody"')).toBeInTheDocument();
    expect(screen.getByText("Try a different name.")).toBeInTheDocument();
    expect(mockListChildren).not.toHaveBeenCalled();
  });

  it("renders one FriendCard per sorted friend through the virtualized list", () => {
    const handleDeleteFriend = vi.fn();
    const { container } = renderList({ handleDeleteFriend });

    const cards = screen.getAllByTestId("friend-card");
    expect(cards).toHaveLength(2);
    expect(cards[0]).toHaveTextContent("zeta");
    expect(cards[1]).toHaveTextContent("bob");

    // The List stub received the virtualization config
    expect(mockListChildren).toHaveBeenCalledTimes(1);
    const listProps = mockListChildren.mock.calls[0][0];
    expect(listProps.itemCount).toBe(2);
    expect(listProps.itemSize).toBe(90);
    expect(listProps.height).toBe(window.innerHeight - 200);
    // the className prop is recorded by the stub, not rendered to the DOM
    expect(listProps.className).toContain("custom-scrollbar");
    expect(listProps.innerElementType).toBe("div");
  });

  it("passes each friend through to FriendCard and wires up deletion", async () => {
    const handleDeleteFriend = vi.fn();
    renderList({ handleDeleteFriend });

    const deleteButtons = screen.getAllByTestId("delete-friend");
    await userEvent.click(deleteButtons[0]);

    // First sorted friend is "zeta" (f1)
    expect(handleDeleteFriend).toHaveBeenCalledWith("f1");
  });

  it("falls back to the index as FriendCard key when a friend has no id", async () => {
    const noIdFriends = [{ _id: "1", balance: 5, friend: { username: "ghost" } }];
    const handleDeleteFriend = vi.fn();
    const { container } = renderList({
      friends: noIdFriends,
      sortedFriends: noIdFriends,
      handleDeleteFriend,
    });

    // FriendCard is keyed by index — no crash, card still renders
    expect(container.textContent).toContain("ghost");
    expect(screen.getByTestId("delete-friend")).toHaveTextContent("ghost");

    // clicking delete passes the missing _id (undefined) through
    await userEvent.click(screen.getByTestId("delete-friend"));
    expect(handleDeleteFriend).toHaveBeenCalledWith(undefined);
  });
});
