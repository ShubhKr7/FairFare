// @vitest-environment jsdom

import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

import SearchBar from "../../../../src/components/all-friends/SearchBar";

const renderSearchBar = (props) =>
  render(
    <MemoryRouter>
      <SearchBar {...props} />
    </MemoryRouter>
  );

const badgeOf = (button) =>
  button.querySelector("span.animate-pulse");

describe("SearchBar", () => {
  it("shows the search input and the add-friend link", () => {
    renderSearchBar({ searchQuery: "", setSearchQuery: vi.fn() });

    expect(screen.getByPlaceholderText("Search friend...")).toBeInTheDocument();
    const addFriend = screen.getByRole("button", { title: "Add New Friend" });
    expect(addFriend).toBeInTheDocument();
    expect(screen.getByRole("link")).toHaveAttribute("href", "/add-friend");
  });

  it("calls setSearchQuery with the input value on change", () => {
    const setSearchQuery = vi.fn();
    renderSearchBar({ searchQuery: "", setSearchQuery });

    // the setter is a mock that never re-renders, so drive the input with
    // a change event instead of simulated keystrokes
    fireEvent.change(screen.getByPlaceholderText("Search friend..."), {
      target: { value: "bob" },
    });

    expect(setSearchQuery).toHaveBeenCalledTimes(1);
    expect(setSearchQuery).toHaveBeenCalledWith("bob");
  });

  it("shows the pending-requests badge when user.requests > 0", () => {
    renderSearchBar({
      searchQuery: "",
      setSearchQuery: vi.fn(),
      user: { requests: 3 },
    });

    const button = screen.getByRole("button", { title: "Add New Friend" });
    const badge = badgeOf(button);
    expect(badge).not.toBeNull();
    expect(badge).toHaveTextContent("3");
  });

  it("hides the badge when user.requests is 0", () => {
    renderSearchBar({
      searchQuery: "",
      setSearchQuery: vi.fn(),
      user: { requests: 0 },
    });

    const button = screen.getByRole("button", { title: "Add New Friend" });
    expect(badgeOf(button)).toBeNull();
  });

  it("hides the badge when user is undefined", () => {
    renderSearchBar({ searchQuery: "", setSearchQuery: vi.fn() });

    const button = screen.getByRole("button", { title: "Add New Friend" });
    expect(badgeOf(button)).toBeNull();
  });
});
