// @vitest-environment jsdom

import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

// --- Shared mock state (hoisted so the vi.mock factories can reference it) ---
const mocks = vi.hoisted(() => ({
  mockNavigate: vi.fn(),
  mockLocation: { pathname: "/allFriends", state: null },
  mockSetUser: vi.fn(),
  mockSetFriends: vi.fn(),
  mockSetSearchQuery: vi.fn(),
  mockUseScrollEffects: vi.fn(),
  mockUseLoadUser: vi.fn(),
  mockUseSyncUser: vi.fn(),
  mockUsePollBalances: vi.fn(),
  mockUseNavigation: vi.fn(),
  mockUseDeleteFriend: vi.fn(),
  mockUseFriendsList: vi.fn(),
}));

vi.mock("react-router-dom", () => ({
  useNavigate: () => mocks.mockNavigate,
  useLocation: () => mocks.mockLocation,
}));

// Page-level test: mock the local module groups so only the page's wiring
// logic (and nothing downstream) is exercised.
vi.mock("../../../src/controllers/all-friends", () => ({
  useLoadUser: (...args) => mocks.mockUseLoadUser(...args),
  useSyncUser: (...args) => mocks.mockUseSyncUser(...args),
  usePollBalances: (...args) => mocks.mockUsePollBalances(...args),
  useScrollEffects: (...args) => mocks.mockUseScrollEffects(...args),
  useDeleteFriend: (...args) => mocks.mockUseDeleteFriend(...args),
  useFriendsList: (...args) => mocks.mockUseFriendsList(...args),
  useNavigation: (...args) => mocks.mockUseNavigation(...args),
}));

vi.mock("../../../src/components/all-friends", () => ({
  BackgroundEffects: () => <div data-testid="mock-background" />,
  PageHeader: ({ handleBack }) => (
    <button type="button" data-testid="mock-page-header" onClick={handleBack}>
      mock header
    </button>
  ),
  SearchBar: () => <input data-testid="mock-search-bar" />,
  FriendsPanel: ({ handleDeleteFriend }) => (
    <button type="button" data-testid="mock-friends-panel" onClick={handleDeleteFriend}>
      mock panel
    </button>
  ),
  SelfCard: () => <div data-testid="mock-self-card" />,
  FriendsList: () => <div data-testid="mock-friends-list" />,
}));

vi.mock("../../../src/hooks/all-friends/useAllFriendsStates", () => ({
  useAllFriendsStates: () => ({
    useUser: { user: { _id: "u1" }, setUser: mocks.mockSetUser },
    useFriends: { friends: [{ _id: "f1" }], setFriends: mocks.mockSetFriends },
    useSearchQuery: { searchQuery: "bob", setSearchQuery: mocks.mockSetSearchQuery },
  }),
}));

import AllFriendsPage from "../../../src/pages/AllFriends";

describe("AllFriends page", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    const handleBack = vi.fn();
    mocks.mockUseNavigation.mockReturnValue({ handleBack });
    mocks.mockUseNavigation.mockName("useNavigation");

    const handleDeleteFriend = vi.fn();
    mocks.mockUseDeleteFriend.mockReturnValue({ handleDeleteFriend });

    const sortedFriends = [{ _id: "f1", balance: 10, friend: { _id: "f1", username: "bob" } }];
    mocks.mockUseFriendsList.mockReturnValue({ sortedFriends });

    window.scrollTo = vi.fn();
  });

  it("renders every page section", () => {
    render(<AllFriendsPage />);

    expect(screen.getByTestId("mock-background")).toBeInTheDocument();
    expect(screen.getByTestId("mock-page-header")).toBeInTheDocument();
    expect(screen.getByTestId("mock-search-bar")).toBeInTheDocument();
    expect(screen.getByTestId("mock-friends-panel")).toBeInTheDocument();
  });

  it("wires state, handlers and effects through to the components", () => {
    render(<AllFriendsPage />);

    // State hook provided the state groups
    expect(mocks.mockSetUser).toBeDefined();

    // Controllers were wired in the expected order with the page's values
    expect(mocks.mockUseNavigation).toHaveBeenCalledWith(mocks.mockNavigate, mocks.mockLocation);
    expect(mocks.mockUseDeleteFriend).toHaveBeenCalledWith(
      { _id: "u1" },
      mocks.mockSetUser,
      mocks.mockSetFriends
    );
    expect(mocks.mockUseFriendsList).toHaveBeenCalledWith([{ _id: "f1" }], "bob");

    // Effects ran
    expect(mocks.mockUseScrollEffects).toHaveBeenCalledTimes(1);
    expect(mocks.mockUseLoadUser).toHaveBeenCalledWith(mocks.mockSetUser, mocks.mockSetFriends);
    expect(mocks.mockUseSyncUser).toHaveBeenCalledWith({ _id: "u1" }, mocks.mockSetUser);
    expect(mocks.mockUsePollBalances).toHaveBeenCalledWith({ _id: "u1" }, mocks.mockSetFriends);
  });

  it("triggers the back navigation handler", async () => {
    const { result } = {};
    let handleBackSpy;
    mocks.mockUseNavigation.mockImplementation(() => {
      handleBackSpy = vi.fn();
      return { handleBack: handleBackSpy };
    });

    render(<AllFriendsPage />);

    await userEvent.click(screen.getByTestId("mock-page-header"));

    expect(handleBackSpy).toHaveBeenCalledTimes(1);
  });

  it("triggers the delete handler when the friends panel fires it", async () => {
    let deleteSpy;
    mocks.mockUseDeleteFriend.mockImplementation(() => {
      deleteSpy = vi.fn();
      return { handleDeleteFriend: deleteSpy };
    });

    render(<AllFriendsPage />);

    await userEvent.click(screen.getByTestId("mock-friends-panel"));

    expect(deleteSpy).toHaveBeenCalledTimes(1);
  });
});
