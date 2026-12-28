// @vitest-environment jsdom

import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

// Same react-window / FriendCard stubs as FriendsList.test.jsx so the panel
// renders without the real virtualized list.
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
    <div data-testid="friend-card">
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

import FriendsPanel from "../../../../src/components/all-friends/FriendsPanel";

const friends = [
  { _id: "1", balance: 100, friend: { _id: "f1", username: "zeta" } },
];

describe("FriendsPanel", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders the self card and the friends list", () => {
    const navigate = vi.fn();
    const handleDeleteFriend = vi.fn();

    render(
      <FriendsPanel
        user={{ username: "alice" }}
        navigate={navigate}
        friends={friends}
        sortedFriends={friends}
        searchQuery=""
        handleDeleteFriend={handleDeleteFriend}
      />
    );

    // SelfCard
    expect(screen.getByText("alice")).toBeInTheDocument();
    expect(screen.getByText("YOU")).toBeInTheDocument();

    // FriendsList (via the FriendCard stub)
    expect(screen.getByTestId("friend-card")).toHaveTextContent("zeta");
  });

  it("wires the delete handler through to FriendCard", async () => {
    const handleDeleteFriend = vi.fn();

    render(
      <FriendsPanel
        user={null}
        navigate={vi.fn()}
        friends={friends}
        sortedFriends={friends}
        searchQuery=""
        handleDeleteFriend={handleDeleteFriend}
      />
    );

    await userEvent.click(screen.getByTestId("delete-friend"));

    expect(handleDeleteFriend).toHaveBeenCalledWith("f1");
  });

  it("shows the empty state when there are no friends", () => {
    render(
      <FriendsPanel
        user={{ username: "alice" }}
        navigate={vi.fn()}
        friends={[]}
        sortedFriends={[]}
        searchQuery=""
        handleDeleteFriend={vi.fn()}
      />
    );

    expect(screen.getByText("No friends yet")).toBeInTheDocument();
  });
});
