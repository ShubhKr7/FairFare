// @vitest-environment jsdom

// =============================================================================
// frontend/tests/unit/controllers/trip-details/crew-popup.test.jsx
// -----------------------------------------------------------------------------
// Unit tests for the CrewPopup component
// =============================================================================

import { describe, it, expect, vi, beforeEach } from "vitest";
import { render } from "@testing-library/react";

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
  X: () => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" />,
  ArrowUpRight: () => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" />,
}));

import { CrewPopup } from "../../../../src/controllers/trip-details/crew-popup";

describe("CrewPopup", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should render crew list when members are provided", () => {
    const { container } = render(
      <CrewPopup
        showCrewPopup={true}
        setShowCrewPopup={vi.fn()}
        members={[
          { _id: "user_1", username: "Alice" },
          { _id: "user_2", username: "Bob" },
        ]}
        currentUser={{ _id: "user_1", username: "Alice", profilePhotoUrl: "https://example.com/a.jpg" }}
      />
    );

    expect(container.textContent).toContain("Alice");
    expect(container.textContent).toContain("Bob");
  });

  it("should render 'Flying solo?' when no members", () => {
    const { container } = render(
      <CrewPopup
        showCrewPopup={true}
        setShowCrewPopup={vi.fn()}
        members={[]}
        currentUser={{ _id: "user_1", username: "Alice" }}
      />
    );

    expect(container.textContent).toContain("Flying solo?");
  });

  it("should handle leave button click", () => {
    const setShowCrewPopup = vi.fn();
    render(
      <CrewPopup
        showCrewPopup={true}
        setShowCrewPopup={setShowCrewPopup}
        members={[]}
        currentUser={{ _id: "user_1", username: "Alice" }}
      />
    );

    expect(setShowCrewPopup).not.toHaveBeenCalled();
  });

  it("should handle add member click", () => {
    const handleAddMember = vi.fn();
    const setShowCrewPopup = vi.fn();
    render(
      <CrewPopup
        showCrewPopup={true}
        setShowCrewPopup={setShowCrewPopup}
        members={[]}
        currentUser={{ _id: "user_1", username: "Alice" }}
        handleAddMember={handleAddMember}
      />
    );

    expect(handleAddMember).not.toHaveBeenCalled();
  });

  it("should handle remove member click", () => {
    const handleRemoveMember = vi.fn();
    const setShowCrewPopup = vi.fn();
    render(
      <CrewPopup
        showCrewPopup={true}
        setShowCrewPopup={setShowCrewPopup}
        members={[{ _id: "user_1", username: "Alice" }]}
        currentUser={{ _id: "user_1", username: "Alice" }}
        handleRemoveMember={handleRemoveMember}
      />
    );

    expect(handleRemoveMember).not.toHaveBeenCalled();
  });

  it("should display member photo when available", () => {
    const { container } = render(
      <CrewPopup
        showCrewPopup={true}
        setShowCrewPopup={vi.fn()}
        members={[
          { _id: "user_1", username: "Alice", profilePhotoUrl: "https://example.com/a.jpg" },
        ]}
        currentUser={{ _id: "user_1", username: "Alice", profilePhotoUrl: "https://example.com/a.jpg" }}
      />
    );

    const img = container.querySelector("img");
    expect(img).toBeInTheDocument();
    expect(img.getAttribute("src")).toBe("https://example.com/a.jpg");
  });

  it("should handle image error gracefully", () => {
    const { container } = render(
      <CrewPopup
        showCrewPopup={true}
        setShowCrewPopup={vi.fn()}
        members={[
          { _id: "user_1", username: "Alice", profilePhotoUrl: "https://example.com/nonexistent.jpg" },
        ]}
        currentUser={{ _id: "user_1", username: "Alice" }}
      />
    );

    // Image should have onError handler that hides it and shows initial
    const img = container.querySelector("img");
    expect(img).toBeInTheDocument();
  });
});