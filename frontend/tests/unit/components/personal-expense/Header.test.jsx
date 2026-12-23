// =============================================================================
// frontend/tests/unit/components/personal-expense/Header.test.jsx
// Unit tests for the personal-expense Header component
// =============================================================================

// @vitest-environment jsdom

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import React from "react";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";

vi.mock("react-router-dom", () => ({
  Link: ({ children, to, ...rest }) =>
    React.createElement("a", { href: to, "data-testid": "profile-link", ...rest }, children),
  useNavigate: () => vi.fn(),
}));

import { Header } from "../../../../src/components/personal-expense/Header";

describe("Header component (personal-expense)", () => {
  const user = {
    _id: "user_123",
    username: "alice",
    profilePhotoUrl: "https://example.com/photo.jpg",
  };

  beforeEach(() => vi.clearAllMocks());
  afterEach(() => cleanup());

  it("renders the avatar photo, username, YOU badge and record count", () => {
    render(<Header navigate={vi.fn()} storedUser={user} totalCount={42} />);
    expect(screen.getByAltText("User")).toHaveAttribute(
      "src",
      "https://example.com/photo.jpg"
    );
    expect(screen.getByText("alice")).toBeInTheDocument();
    expect(screen.getByText("Personal Ledger")).toBeInTheDocument();
    expect(screen.getByText("42 RECORDS")).toBeInTheDocument();
    expect(screen.getByTestId("profile-link")).toHaveAttribute(
      "href",
      "/public-profile/user_123"
    );
  });

  it("shows the username initial when there is no profile photo", () => {
    render(
      <Header
        navigate={vi.fn()}
        storedUser={{ _id: "user_123", username: "alice" }}
        totalCount={0}
      />
    );
    expect(screen.getByText("A")).toBeInTheDocument();
    expect(screen.queryByAltText("User")).toBeNull();
  });

  it("navigates back when the back button is clicked", () => {
    const navigate = vi.fn();
    render(<Header navigate={navigate} storedUser={user} totalCount={1} />);
    fireEvent.click(screen.getAllByRole("button")[0]);
    expect(navigate).toHaveBeenCalledWith(-1);
  });

  it("renders gracefully when storedUser is missing", () => {
    render(<Header navigate={vi.fn()} storedUser={undefined} totalCount={3} />);
    expect(screen.getByTestId("profile-link")).toHaveAttribute(
      "href",
      "/public-profile/undefined"
    );
    expect(screen.getByText("3 RECORDS")).toBeInTheDocument();
  });
});
