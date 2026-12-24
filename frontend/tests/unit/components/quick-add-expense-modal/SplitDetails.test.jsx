// =============================================================================
// frontend/tests/unit/components/quick-add-expense-modal/SplitDetails.test.jsx
// Unit tests for the QuickAddExpenseModal SplitDetails component
// =============================================================================

// @vitest-environment jsdom

import { describe, it, expect, vi, afterEach, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";

import {
  SplitDetails,
} from "../../../../src/components/quick-add-expense-modal/SplitDetails";

// Default props for all tests
const defaultProps = {
  mode: "friends",
  amount: "500",
  selectedFriends: ["friend_123"],
  friends: [{ friend: { _id: "friend_123", username: "Alice" } }],
  splitMode: "equally",
  setSplitMode: vi.fn(),
  includeMe: true,
  setIncludeMe: vi.fn(),
  setSelectedFriends: vi.fn(),
  setIsFriendsFormOpen: vi.fn(),
};

describe("SplitDetails component (quick-add-expense-modal)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders nothing when mode is not friends", () => {
    const { container } = render(
      <SplitDetails mode="personal" selectedFriends={[]} />
    );
    expect(container.textContent).toBe("");
  });

  it("renders nothing when mode is friends but no selectedFriends", () => {
    const { container } = render(
      <SplitDetails mode="friends" selectedFriends={[]} />
    );
    expect(container.textContent).toBe("");
  });

  it("renders including you toggle when mode is friends with selectedFriends and includeMe is true", () => {
    render(
      <SplitDetails mode="friends" selectedFriends={["friend_123"]} friends={[{ friend: { _id: "friend_123", username: "Alice" } }] } includeMe={true} />
    );
    const includeToggle = screen.getByRole("button", { name: /Including You/ });
    expect(includeToggle).toBeInTheDocument();
  });

  it("renders excluding you toggle when mode is friends with selectedFriends", () => {
    render(
      <SplitDetails mode="friends" selectedFriends={["friend_123"]} friends={[{ friend: { _id: "friend_123", username: "Alice" } }] } includeMe={false} />
    );
    const excludeToggle = screen.getByRole("button", { name: /Excluding You/ });
    expect(excludeToggle).toBeInTheDocument();
  });

  it("renders friend share amount", () => {
    render(
      <SplitDetails
        mode="friends"
        selectedFriends={["friend_123"]}
        amount="500"
        friends={[{ friend: { _id: "friend_123", username: "Alice" } }] }
        includeMe={true}
        splitMode="equally"
      />
    );
    const shareTexts = screen.getAllByText("₹250.00");
    expect(shareTexts).toHaveLength(2);
  });

  it("renders friend chip with X button", () => {
    render(
      <SplitDetails
        mode="friends"
        selectedFriends={["friend_123"]}
        amount="500"
        includeMe={true}
        friends={[{ friend: { _id: "friend_123", username: "Alice" } }] }
        setIncludeMe={vi.fn()}
        setSelectedFriends={vi.fn()}
        setIsFriendsFormOpen={vi.fn()}
        setSplitMode={vi.fn()}
      />
    );
    const friendChip = screen.getByText("Alice");
    expect(friendChip).toBeInTheDocument();
  });

  it("removes friend when X is clicked", () => {
    const handleRemove = vi.fn();
    render(
      <SplitDetails
        mode="friends"
        selectedFriends={["friend_123"]}
        amount="500"
        includeMe={false}
        friends={[{ friend: { _id: "friend_123", username: "Alice" } }] }
        setSelectedFriends={handleRemove}
        setIncludeMe={vi.fn()}
        setIsFriendsFormOpen={vi.fn()}
        setSplitMode={vi.fn()}
      />
    );
    // The X button is an SVG icon with no accessible name
    // We can find the friend chip container and then find the X button within it
    const aliceText = screen.getByText("Alice");
    const chipContainer = aliceText.closest("div");
    // The X button is the next sibling after the span with username
    const removeButton = chipContainer?.querySelector("button");
    fireEvent.click(removeButton);
    expect(handleRemove).toHaveBeenCalledTimes(1);
  });

  it("renders plus button to open friends form", () => {
    render(
      <SplitDetails
        mode="friends"
        selectedFriends={["friend_123"]}
        amount="500"
        includeMe={true}
        friends={[{ friend: { _id: "friend_123", username: "Alice" } }] }
      />
    );
    const plusButton = screen.getByRole("button", { name: /\+/ });
    expect(plusButton).toBeInTheDocument();
  });

  it("renders equally mode selection", () => {
    render(
      <SplitDetails
        mode="friends"
        selectedFriends={["friend_123"]}
        amount="500"
        includeMe={true}
        friends={[{ friend: { _id: "friend_123", username: "Alice" } }] }
      />
    );
    const equallyButton = screen.getByRole("button", { name: /Equally/ });
    expect(equallyButton).toBeInTheDocument();
  });

  it("renders unequally mode selection", () => {
    render(
      <SplitDetails
        mode="friends"
        selectedFriends={["friend_123"]}
        amount="500"
        includeMe={true}
        friends={[{ friend: { _id: "friend_123", username: "Alice" } }] }
      />
    );
    const unequallyButton = screen.getByRole("button", { name: /Unequally/ });
    expect(unequallyButton).toBeInTheDocument();
  });

  it("toggles includeMe when Including/Excluding button clicked", () => {
    const setIncludeMe = vi.fn();
    render(
      <SplitDetails
        mode="friends"
        selectedFriends={["friend_123"]}
        amount="500"
        includeMe={true}
        friends={[{ friend: { _id: "friend_123", username: "Alice" } }] }
        setIncludeMe={setIncludeMe}
        setSelectedFriends={vi.fn()}
        setIsFriendsFormOpen={vi.fn()}
        setSplitMode={vi.fn()}
      />
    );
    fireEvent.click(screen.getByRole("button", { name: /Including You/ }));
    expect(setIncludeMe).toHaveBeenCalledWith(false);
  });

  it("renders multiple selected friends correctly", () => {
    render(
      <SplitDetails
        mode="friends"
        selectedFriends={["friend_123", "friend_456"]}
        amount="500"
        includeMe={true}
        friends={[
          { friend: { _id: "friend_123", username: "Alice" } },
          { friend: { _id: "friend_456", username: "Bob" } }
        ]}
        setIncludeMe={vi.fn()}
        setSelectedFriends={vi.fn()}
        setIsFriendsFormOpen={vi.fn()}
        setSplitMode={vi.fn()}
      />
    );
    expect(screen.getByText("Alice")).toBeInTheDocument();
    expect(screen.getByText("Bob")).toBeInTheDocument();
  });

  it("renders You chip when includeMe is true", () => {
    render(
      <SplitDetails
        mode="friends"
        selectedFriends={["friend_123"]}
        amount="500"
        includeMe={true}
        friends={[{ friend: { _id: "friend_123", username: "Alice" } }] }
        setIncludeMe={vi.fn()}
        setSelectedFriends={vi.fn()}
        setIsFriendsFormOpen={vi.fn()}
        setSplitMode={vi.fn()}
      />
    );
    expect(screen.getByText("You")).toBeInTheDocument();
  });

  it("switches to unequally mode when clicked", () => {
    const setSplitMode = vi.fn();
    render(
      <SplitDetails
        mode="friends"
        selectedFriends={["friend_123"]}
        amount="500"
        includeMe={true}
        friends={[{ friend: { _id: "friend_123", username: "Alice" } }] }
        setSplitMode={setSplitMode}
        setIsFriendsFormOpen={vi.fn()}
      />
    );
    fireEvent.click(screen.getByRole("button", { name: /Unequally/ }));
    expect(setSplitMode).toHaveBeenCalledWith("unequally");
  });

  it("excludes you from the split when the You chip X is clicked", () => {
    const setIncludeMe = vi.fn();
    render(
      <SplitDetails
        mode="friends"
        selectedFriends={["friend_123"]}
        amount="500"
        includeMe={true}
        friends={[{ friend: { _id: "friend_123", username: "Alice" } }]}
        setIncludeMe={setIncludeMe}
        setSelectedFriends={vi.fn()}
        setIsFriendsFormOpen={vi.fn()}
        setSplitMode={vi.fn()}
      />
    );
    const youChip = screen.getByText("You").closest("div");
    const removeYouButton = youChip?.querySelector("button");
    fireEvent.click(removeYouButton);
    expect(setIncludeMe).toHaveBeenCalledWith(false);
  });

  it("closes the friends form when the plus button is clicked", () => {
    const setIsFriendsFormOpen = vi.fn();
    render(
      <SplitDetails
        mode="friends"
        selectedFriends={["friend_123"]}
        amount="500"
        includeMe={true}
        friends={[{ friend: { _id: "friend_123", username: "Alice" } }]}
        setIncludeMe={vi.fn()}
        setSelectedFriends={vi.fn()}
        setIsFriendsFormOpen={setIsFriendsFormOpen}
        setSplitMode={vi.fn()}
      />
    );
    fireEvent.click(screen.getByRole("button", { name: /\+/ }));
    expect(setIsFriendsFormOpen).toHaveBeenCalledWith(false);
  });

  it("switches to equally mode when the Equally button is clicked", () => {
    const setSplitMode = vi.fn();
    render(
      <SplitDetails
        mode="friends"
        selectedFriends={["friend_123"]}
        amount="500"
        includeMe={true}
        friends={[{ friend: { _id: "friend_123", username: "Alice" } }]}
        setIncludeMe={vi.fn()}
        setSelectedFriends={vi.fn()}
        setIsFriendsFormOpen={vi.fn()}
        setSplitMode={setSplitMode}
        splitMode="unequally"
      />
    );
    fireEvent.click(screen.getByRole("button", { name: /Equally/ }));
    expect(setSplitMode).toHaveBeenCalledWith("equally");
  });

  it("renders the friend photo when profilePhotoUrl is present", () => {
    const { container } = render(
      <SplitDetails
        mode="friends"
        selectedFriends={["friend_123"]}
        amount="500"
        includeMe={false}
        friends={[{ friend: { _id: "friend_123", username: "Alice", profilePhotoUrl: "https://cdn.example.com/a.png" } }]}
        setIncludeMe={vi.fn()}
        setSelectedFriends={vi.fn()}
        setIsFriendsFormOpen={vi.fn()}
        setSplitMode={vi.fn()}
      />
    );
    const img = container.querySelector("img");
    expect(img).not.toBeNull();
    expect(img).toHaveAttribute("src", "https://cdn.example.com/a.png");
  });

  it("executes the friend removal updater passed to setSelectedFriends", () => {
    const updaters = [];
    const setSelectedFriends = vi.fn((arg) => {
      if (typeof arg === "function") updaters.push(arg);
    });
    render(
      <SplitDetails
        mode="friends"
        selectedFriends={["friend_123"]}
        amount="500"
        includeMe={false}
        friends={[{ friend: { _id: "friend_123", username: "Alice" } }]}
        setSelectedFriends={setSelectedFriends}
        setIncludeMe={vi.fn()}
        setIsFriendsFormOpen={vi.fn()}
        setSplitMode={vi.fn()}
      />
    );
    const aliceText = screen.getByText("Alice");
    const chipContainer = aliceText.closest("div");
    const removeButton = chipContainer?.querySelector("button");
    fireEvent.click(removeButton);
    expect(updaters.length).toBe(1);
    expect(updaters[0](["friend_123", "friend_456"])).toEqual(["friend_456"]);
  });

  it("renders an empty chip when the selected friend is not in the friends list", () => {
    render(
      <SplitDetails
        mode="friends"
        selectedFriends={["friend_999"]}
        amount="500"
        includeMe={false}
        friends={[]}
        setIncludeMe={vi.fn()}
        setSelectedFriends={vi.fn()}
        setIsFriendsFormOpen={vi.fn()}
        setSplitMode={vi.fn()}
        splitMode="unequally"
      />
    );
    expect(screen.queryByText("Alice")).toBeNull();
  });

  it("does not render share amounts when the amount is empty", () => {
    render(
      <SplitDetails
        mode="friends"
        selectedFriends={["friend_123"]}
        amount=""
        includeMe={true}
        friends={[{ friend: { _id: "friend_123", username: "Alice" } }]}
        setIncludeMe={vi.fn()}
        setSelectedFriends={vi.fn()}
        setIsFriendsFormOpen={vi.fn()}
        setSplitMode={vi.fn()}
        splitMode="equally"
      />
    );
    expect(screen.queryByText("₹0")).toBeNull();
    expect(screen.queryByText("₹250.00")).toBeNull();
  });
});