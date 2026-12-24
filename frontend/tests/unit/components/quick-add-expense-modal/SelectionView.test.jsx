// =============================================================================
// frontend/tests/unit/components/quick-add-expense-modal/SelectionView.test.jsx
// Unit tests for the QuickAddExpenseModal SelectionView component
// =============================================================================

// @vitest-environment jsdom

import { describe, it, expect, vi, afterEach, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";

import {
  SelectionView,
} from "../../../../src/components/quick-add-expense-modal/SelectionView";

// Default props for all tests
const defaultProps = {
  mode: "group",
  searchQuery: "",
  setSearchQuery: vi.fn(),
  filteredTrips: [],
  filteredFriends: [],
  tripsLoading: false,
  friendsLoading: false,
  selectedFriends: [],
  setSelectedFriends: vi.fn(),
  handleGroupSelect: vi.fn(),
  setIsFriendsFormOpen: vi.fn(),
  setMode: vi.fn(),
};

describe("SelectionView component (quick-add-expense-modal)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders search input with placeholder for groups mode", () => {
    render(<SelectionView {...defaultProps} mode="group" />);
    const searchInput = screen.getByPlaceholderText(/Search your groups/i);
    expect(searchInput).toBeInTheDocument();
    expect(searchInput.placeholder).toContain("Search your groups");
  });

  it("renders search input with placeholder for friends mode", () => {
    render(<SelectionView {...defaultProps} mode="friends" />);
    const searchInput = screen.getByPlaceholderText(/Search friends/i);
    expect(searchInput).toBeInTheDocument();
    expect(searchInput.placeholder).toContain("Search friends");
  });

  it("renders clear button when searchQuery is set", () => {
    render(<SelectionView {...defaultProps} searchQuery="test" />);
    const clearButton = screen.getByTestId("x-icon").closest('button');
    expect(clearButton).toBeInTheDocument();
  });

  it("renders loading spinner when tripsLoading is true", () => {
    render(<SelectionView {...defaultProps} tripsLoading={true} />);
    const spinner = screen.getByRole("status");
    expect(spinner).toBeInTheDocument();
  });

  it("renders loading spinner when friendsLoading is true", () => {
    render(<SelectionView {...defaultProps} mode="friends" friendsLoading={true} />);
    const spinner = screen.getByRole("status");
    expect(spinner).toBeInTheDocument();
  });

  it("renders empty state when no groups and not loading", () => {
    render(<SelectionView {...defaultProps} mode="group" filteredTrips={[]} friendsLoading={false} tripsLoading={false} />);
    const emptyState = screen.getByText(/no groups yet/i);
    expect(emptyState).toBeInTheDocument();
  });

  it("renders groups list when trips available", () => {
    render(
      <SelectionView
        {...defaultProps}
        mode="group"
        filteredTrips={[{ _id: "1", name: "Work Trip", members: [1, 2, 3] }]}
      />
    );
    const groupItem = screen.getByRole("button", { name: /Work Trip/i });
    expect(groupItem).toBeInTheDocument();
  });

  it("renders friends list when mode is friends", () => {
    render(
      <SelectionView
        {...defaultProps}
        mode="friends"
        filteredFriends={[{ friend: { _id: "friend_123", username: "alice" } }]}
      />
    );
    const friendItem = screen.getByRole("button", { name: /alice/i });
    expect(friendItem).toBeInTheDocument();
  });

  it("renders friends avatar with username initial", () => {
    render(
      <SelectionView
        {...defaultProps}
        mode="friends"
        filteredFriends={[{ friend: { _id: "friend_123", username: "alice" } }]}
      />
    );
    const avatar = screen.getByText("a");
    expect(avatar).toBeInTheDocument();
  });

  it("renders friends with checkmark when selected", () => {
    render(
      <SelectionView
        {...defaultProps}
        mode="friends"
        filteredFriends={[{ friend: { _id: "friend_123", username: "alice" } }]}
        selectedFriends={["friend_123"]}
      />
    );
    const checkmark = screen.getByTestId("check-circle-icon");
    expect(checkmark).toBeInTheDocument();
  });

  it("navigates when group item clicked", () => {
    const handleGroupSelect = vi.fn();
    render(
      <SelectionView
        {...defaultProps}
        mode="group"
        filteredTrips={[{ _id: "1", name: "Work Trip", members: [1, 2, 3] }]}
        handleGroupSelect={handleGroupSelect}
      />
    );
    fireEvent.click(screen.getByRole("button", { name: /Work Trip/i }));
    expect(handleGroupSelect).toHaveBeenCalled();
  });

  it("shows CTA when friends selected", () => {
    render(
      <SelectionView
        {...defaultProps}
        mode="friends"
        filteredFriends={[{ friend: { _id: "friend_123", username: "alice" } }]}
        selectedFriends={["friend_123"]}
      />
    );
    const cta = screen.getByRole("button", { name: /Continue with 1 friend/i });
    expect(cta).toBeInTheDocument();
  });

  it("shows cancel and go back button", () => {
    render(<SelectionView {...defaultProps} />);
    const cancel = screen.getByRole("button", { name: /Cancel and go back/i });
    expect(cancel).toBeInTheDocument();
  });

  it("clears search query when clear button clicked", () => {
    const setSearchQuery = vi.fn();
    render(
      <SelectionView
        {...defaultProps}
        searchQuery="test"
        setSearchQuery={setSearchQuery}
      />
    );
    const clearButton = screen.getByTestId("x-icon").closest('button');
    fireEvent.click(clearButton);
    expect(setSearchQuery).toHaveBeenCalledWith("");
  });

  it("toggles friend selection when clicked", () => {
    const setSelectedFriends = vi.fn();
    render(
      <SelectionView
        {...defaultProps}
        mode="friends"
        filteredFriends={[{ friend: { _id: "friend_123", username: "alice" } }]}
        setSelectedFriends={setSelectedFriends}
      />
    );
    fireEvent.click(screen.getByRole("button", { name: /alice/i }));
    expect(setSelectedFriends).toHaveBeenCalled();
  });

  it("shows no matching results when searchQuery has no matches", () => {
    render(
      <SelectionView
        {...defaultProps}
        mode="friends"
        searchQuery="nonexistent"
      />
    );
    expect(screen.getByText(/No matching results/i)).toBeInTheDocument();
  });

  it("renders multiple groups correctly", () => {
    render(
      <SelectionView
        {...defaultProps}
        mode="group"
        filteredTrips={[
          { _id: "1", name: "Work Trip", members: [1, 2, 3] },
          { _id: "2", name: "Vacation Trip", members: [4, 5] }
        ]}
      />
    );
    expect(screen.getByRole("button", { name: /Work Trip/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Vacation Trip/i })).toBeInTheDocument();
  });

  it("renders multiple friends correctly", () => {
    render(
      <SelectionView
        {...defaultProps}
        mode="friends"
        filteredFriends={[
          { friend: { _id: "friend_123", username: "alice" } },
          { friend: { _id: "friend_456", username: "bob" } }
        ]}
      />
    );
    expect(screen.getByRole("button", { name: /alice/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /bob/i })).toBeInTheDocument();
  });

  it("shows correct CTA when multiple friends selected", () => {
    render(
      <SelectionView
        {...defaultProps}
        mode="friends"
        filteredFriends={[
          { friend: { _id: "friend_123", username: "alice" } },
          { friend: { _id: "friend_456", username: "bob" } }
        ]}
        selectedFriends={["friend_123", "friend_456"]}
      />
    );
    const cta = screen.getByRole("button", { name: /Continue with 2 friends/i });
    expect(cta).toBeInTheDocument();
  });

  it("updates search query on input change", () => {
    const setSearchQuery = vi.fn();
    render(
      <SelectionView
        {...defaultProps}
        setSearchQuery={setSearchQuery}
      />
    );
    const searchInput = screen.getByRole("textbox");
    fireEvent.change(searchInput, { target: { value: "new search" } });
    expect(setSearchQuery).toHaveBeenCalledWith("new search");
  });

  it("calls setIsFriendsFormOpen when CTA clicked", () => {
    const setIsFriendsFormOpen = vi.fn();
    render(
      <SelectionView
        {...defaultProps}
        mode="friends"
        filteredFriends={[{ friend: { _id: "friend_123", username: "alice" } }]}
        selectedFriends={["friend_123"]}
        setIsFriendsFormOpen={setIsFriendsFormOpen}
      />
    );
    const cta = screen.getByRole("button", { name: /Continue with 1 friend/i });
    fireEvent.click(cta);
    expect(setIsFriendsFormOpen).toHaveBeenCalledWith(true);
  });

  it("calls setMode when cancel button clicked", () => {
    const setMode = vi.fn();
    render(
      <SelectionView
        {...defaultProps}
        setMode={setMode}
      />
    );
    const cancel = screen.getByRole("button", { name: /Cancel and go back/i });
    fireEvent.click(cancel);
    expect(setMode).toHaveBeenCalledWith("personal");
  });

  it("renders friends with profile photo", () => {
    render(
      <SelectionView
        {...defaultProps}
        mode="friends"
        filteredFriends={[{
          friend: {
            _id: "friend_123",
            username: "alice",
            profilePhotoUrl: "https://example.com/photo.jpg"
          }
        }]}
      />
    );
    const img = screen.getByRole("presentation");
    expect(img).toBeInTheDocument();
    expect(img).toHaveAttribute("src", "https://example.com/photo.jpg");
  });

  it("removes a selected friend when clicked again (toggle off branch)", () => {
    const captured = [];
    const setSelectedFriends = vi.fn((updater) => captured.push(updater));
    render(
      <SelectionView
        {...defaultProps}
        mode="friends"
        filteredFriends={[{ friend: { _id: "friend_123", username: "alice" } }]}
        selectedFriends={["friend_123"]}
        setSelectedFriends={setSelectedFriends}
      />
    );
    fireEvent.click(screen.getByRole("button", { name: /alice/i }));
    expect(setSelectedFriends).toHaveBeenCalled();
    expect(captured.length).toBe(1);
    expect(captured[0](["friend_123"])).toEqual([]);
  });

  it("adds a friend not already selected (toggle on branch)", () => {
    const captured = [];
    const setSelectedFriends = vi.fn((updater) => captured.push(updater));
    render(
      <SelectionView
        {...defaultProps}
        mode="friends"
        filteredFriends={[{ friend: { _id: "friend_123", username: "alice" } }]}
        selectedFriends={[]}
        setSelectedFriends={setSelectedFriends}
      />
    );
    fireEvent.click(screen.getByRole("button", { name: /alice/i }));
    expect(captured.length).toBe(1);
    expect(captured[0]([])).toEqual(["friend_123"]);
  });

  it("renders the friends-mode empty state when no friends are available", () => {
    render(
      <SelectionView
        {...defaultProps}
        mode="friends"
        filteredFriends={[]}
      />
    );
    expect(screen.getByText(/No friend/i)).toBeInTheDocument();
    expect(screen.getByText(/You haven't added any friend/i)).toBeInTheDocument();
  });

  it("falls back to zero members when a group has no members array", () => {
    render(
      <SelectionView
        {...defaultProps}
        mode="group"
        filteredTrips={[{ _id: "g1", name: "Group" }]}
      />
    );
    expect(screen.getByText("0 members")).toBeInTheDocument();
  });

  it("renders the friend email as the subtitle in friends mode", () => {
    render(
      <SelectionView
        {...defaultProps}
        mode="friends"
        filteredFriends={[{ friend: { _id: "friend_123", username: "alice", email: "alice@example.com" } }]}
      />
    );
    expect(screen.getByText("alice@example.com")).toBeInTheDocument();
  });
});