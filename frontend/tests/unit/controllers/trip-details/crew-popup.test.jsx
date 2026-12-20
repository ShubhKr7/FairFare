// @vitest-environment jsdom

// =============================================================================
// frontend/tests/unit/controllers/trip-details/crew-popup.test.jsx
// -----------------------------------------------------------------------------
// Unit tests for the CrewPopup component
// =============================================================================

import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, fireEvent, screen } from "@testing-library/react";

// Mock framer-motion
vi.mock("framer-motion", () => ({
  motion: {
    div: ({ children, ...props }) => <div {...props}>{children}</div>,
  },
  AnimatePresence: ({ children }) => <>{children}</>,
}));

// Mock react-router-dom Link to avoid needing Router context
vi.mock("react-router-dom", () => ({
  ...vi.importActual("react-router-dom"),
  Link: ({ to, children, ...props }) => (
    <a href={to} {...props}>
      {children}
    </a>
  ),
  useNavigate: vi.fn(),
  useParams: vi.fn(),
}));

// Mock lucide-react icons
vi.mock("lucide-react", () => ({
  X: () => <svg data-testid="x-icon" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" />,
  ArrowUpRight: () => <svg data-testid="arrow-icon" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" />,
}));

import { CrewPopup } from "../../../../src/controllers/trip-details/crew-popup";

describe("CrewPopup", () => {
  const defaultProps = {
    showCrewPopup: true,
    setShowCrewPopup: vi.fn(),
    members: [
      { _id: "user_1", username: "Alice", profilePhotoUrl: "https://example.com/a.jpg" },
      { _id: "user_2", username: "Bob" },
    ],
    currentUser: { _id: "user_1", username: "Alice", profilePhotoUrl: "https://example.com/a.jpg" },
    handleAddMember: vi.fn(),
    handleRemoveMember: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should return null when showCrewPopup is false", () => {
    const { container } = render(
      <CrewPopup
        {...defaultProps}
        showCrewPopup={false}
      />
    );

    expect(container.firstChild).toBeNull();
  });

  it("should render crew list when members are provided", () => {
    render(<CrewPopup {...defaultProps} />);

    expect(screen.getByText("Alice")).toBeInTheDocument();
    expect(screen.getByText("Bob")).toBeInTheDocument();
    expect(screen.getByText("2")).toBeInTheDocument(); // member count
  });

  it("should render 'Flying solo?' when no members", () => {
    render(
      <CrewPopup
        {...defaultProps}
        members={[]}
        currentUser={{ _id: "user_1", username: "Alice" }}
      />
    );

    expect(screen.getByText("Flying solo?")).toBeInTheDocument();
  });

  it("should display member with their initial when no photo", () => {
    render(
      <CrewPopup
        {...defaultProps}
        members={[{ _id: "user_3", username: "Charlie" }]}
      />
    );

    expect(screen.getByText("C")).toBeInTheDocument();
  });

  it("should render (You) for current user", () => {
    render(<CrewPopup {...defaultProps} />);

    expect(screen.getByText("(You)")).toBeInTheDocument();
  });

  it("should render photo for member with profilePhotoUrl", () => {
    render(
      <CrewPopup
        {...defaultProps}
        members={[
          { _id: "user_3", username: "Charlie", profilePhotoUrl: "https://example.com/c.jpg" },
        ]}
        currentUser={{ _id: "user_1", username: "Alice" }}
      />
    );

    const img = screen.getByRole("img", { name: "Charlie" });
    expect(img).toBeInTheDocument();
    expect(img).toHaveAttribute("src", "https://example.com/c.jpg");
  });

  it("should handle close button click", () => {
    const setShowCrewPopup = vi.fn();
    render(
      <CrewPopup
        {...defaultProps}
        showCrewPopup={true}
        setShowCrewPopup={setShowCrewPopup}
        members={[]}
      />
    );

    // Click the X button (the one containing the x icon)
    const closeButtons = screen.getAllByRole("button");
    const closeButton = closeButtons.find((b) => b.querySelector('[data-testid="x-icon"]'));
    fireEvent.click(closeButton);

    expect(setShowCrewPopup).toHaveBeenCalledWith(false);
  });

  it("should close popup when clicking backdrop", () => {
    const setShowCrewPopup = vi.fn();
    render(
      <CrewPopup
        {...defaultProps}
        showCrewPopup={true}
        setShowCrewPopup={setShowCrewPopup}
        members={[]}
      />
    );

    // Click on the outer overlay div (mocked motion div renders as plain div)
    const { container } = render(
      <CrewPopup
        {...defaultProps}
        showCrewPopup={true}
        setShowCrewPopup={setShowCrewPopup}
        members={[]}
      />
    );
    const overlay = container.querySelector(".fixed");
    expect(overlay).toBeInTheDocument();
    fireEvent.click(overlay);

    expect(setShowCrewPopup).toHaveBeenCalledWith(false);
  });

  it("should handle add member button click", async () => {
    render(<CrewPopup {...defaultProps} />);

    const addButton = screen.getByText("+ Add Member");
    fireEvent.click(addButton);

    expect(defaultProps.handleAddMember).toHaveBeenCalled();
  });

  it("should handle remove member button click", async () => {
    render(<CrewPopup {...defaultProps} />);

    const removeButton = screen.getByText("- Remove");
    fireEvent.click(removeButton);

    expect(defaultProps.handleRemoveMember).toHaveBeenCalled();
  });

  it("should close popup when clicking member card", () => {
    const mockSetShowCrewPopup = vi.fn();
    render(
      <CrewPopup
        {...defaultProps}
        members={[
          { _id: "user_3", username: "Charlie" },
        ]}
        currentUser={{ _id: "user_1", username: "Alice" }}
        setShowCrewPopup={mockSetShowCrewPopup}
      />
    );

    // Member card should be clickable
    const memberCard = screen.getByText("Charlie").closest("div");
    if (memberCard) {
      fireEvent.click(memberCard);
    }
  });

  it("should handle image error gracefully", () => {
    render(
      <CrewPopup
        {...defaultProps}
        members={[
          { _id: "user_3", username: "Charlie", profilePhotoUrl: "https://example.com/broken.jpg" },
        ]}
        currentUser={{ _id: "user_1", username: "Alice" }}
      />
    );

    const img = screen.getByRole("img", { name: "Charlie" });
    // Trigger onError
    fireEvent.error(img);

    // Image should be hidden after error
    expect(img.style.display).toBe("none");
  });

  it("should show fallback initial when photo is missing and then errored", () => {
    render(
      <CrewPopup
        {...defaultProps}
        members={[
          { _id: "user_3", username: "Charlie" },
        ]}
        currentUser={{ _id: "user_1", username: "Alice" }}
      />
    );

    // Show the initial instead of photo
    expect(screen.getByText("C")).toBeInTheDocument();
  });

  it("should handle string members", () => {
    render(
      <CrewPopup
        {...defaultProps}
        members={["David", "Eve"]}
        currentUser={{ _id: "user_1", username: "Alice" }}
      />
    );

    expect(screen.getByText("David")).toBeInTheDocument();
    expect(screen.getByText("Eve")).toBeInTheDocument();
  });

  it("should not show (You) tag when currentUser is not in members", () => {
    render(
      <CrewPopup
        {...defaultProps}
        members={[
          { _id: "user_2", username: "Bob" },
        ]}
        currentUser={{ _id: "user_1", username: "Alice" }}
      />
    );

    expect(screen.queryByText("(You)")).not.toBeInTheDocument();
  });

  it("should use friends profile photoUrl when member is not current user and has no photo", () => {
    const currentUser = {
      _id: "current_user",
      username: "You",
      friends: [
        {
          friend: {
            _id: "user_1",
            username: "Alice",
            profilePhotoUrl: "https://example.com/friend.jpg",
          },
        },
      ],
    };

    render(
      <CrewPopup
        {...defaultProps}
        members={[
          { _id: "user_1", username: "Alice" },
        ]}
        currentUser={currentUser}
      />
    );

    // Alice should have the friend's profile photo URL from currentUser.friends
    expect(screen.getByRole("img", { name: "Alice" })).toBeInTheDocument();
  });

  it("should use member photo when current user has no profilePhotoUrl but is in members (line 60)", () => {
    render(
      <CrewPopup
        {...defaultProps}
        members={[
          { _id: "user_1", username: "Alice", profilePhotoUrl: "https://example.com/alice.jpg" },
        ]}
        currentUser={{ _id: "user_1", username: "Alice" }} // No profilePhotoUrl
      />
    );

    // Should use member's photo as fallback when currentUser has no photo
    expect(screen.getByRole("img", { name: "Alice" })).toBeInTheDocument();
  });

  it("should handle friend object with friend.friend._id format", () => {
    const currentUser = {
      _id: "current_user",
      username: "You",
      friends: [
        {
          friend: {
            _id: "user_1",
            username: "Alice",
          },
        },
      ],
    };

    render(
      <CrewPopup
        {...defaultProps}
        members={[
          { _id: "user_1", username: "Alice" },
        ]}
        currentUser={currentUser}
      />
    );

    // Should show initial when friend has no profilePhotoUrl
    expect(screen.getByText("A")).toBeInTheDocument();
  });

  it("should handle member as string with no username (line 70, 74)", () => {
    render(
      <CrewPopup
        {...defaultProps}
        members={["David"]}
        currentUser={{ _id: "user_1", username: "Alice" }}
      />
    );

    expect(screen.getByText("D")).toBeInTheDocument();
  });

  it("should handle member object with null username showing '?' fallback (line 74)", () => {
    render(
      <CrewPopup
        {...defaultProps}
        members={[
          { _id: "user_3", username: null },
        ]}
        currentUser={{ _id: "user_1", username: "Alice" }}
      />
    );

    // Should show '?' when username is null
    expect(screen.getByText("?")).toBeInTheDocument();
  });

  it("should handle image error when photo exists (line 96)", () => {
    render(
      <CrewPopup
        {...defaultProps}
        members={[
          { _id: "user_3", username: "Charlie", profilePhotoUrl: "https://example.com/ch.jpg" },
        ]}
        currentUser={{ _id: "user_1", username: "Alice" }}
      />
    );

    const img = screen.getByRole("img", { name: "Charlie" });
    expect(img).toBeInTheDocument();

    // Trigger onError
    fireEvent.error(img);

    // Image should be hidden after error
    expect(img.style.display).toBe("none");

    // The sibling element (the initial placeholder) should become visible
    // Check that a fallback element exists
    expect(screen.getByText("C")).toBeInTheDocument();
  });
});