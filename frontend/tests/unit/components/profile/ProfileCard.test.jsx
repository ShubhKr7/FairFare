// @vitest-environment jsdom

// =============================================================================
// frontend/tests/unit/components/profile/ProfileCard.test.jsx
// -----------------------------------------------------------------------------
// Unit tests for the ProfileCard component
// =============================================================================

import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import ProfileCard from "../../../../src/components/profile/ProfileCard";

// Mock lucide-react icon used by ProfileCard
vi.mock("lucide-react", () => ({
  Crown: () => <svg data-testid="crown-icon" />,
}));

describe("ProfileCard component", () => {
  it("renders the premium badge", () => {
    render(<ProfileCard>Test User</ProfileCard>);

    expect(screen.getByText("Premium Member")).toBeInTheDocument();
  });

  it("renders the children inside the card header heading", () => {
    render(<ProfileCard>Test User</ProfileCard>);

    const heading = screen.getByRole("heading", { name: "Test User" });
    expect(heading).toBeInTheDocument();
  });

  it("renders the tagline", () => {
    render(<ProfileCard>Test User</ProfileCard>);

    expect(
      screen.getByText("Manage your personal identity and preferences")
    ).toBeInTheDocument();
  });

  it("renders different children", () => {
    render(<ProfileCard>Another User</ProfileCard>);

    expect(screen.getByRole("heading", { name: "Another User" })).toBeInTheDocument();
  });

  it("renders with empty children without crashing", () => {
    const { container } = render(<ProfileCard />);

    expect(container.firstChild).toBeInTheDocument();
  });
});
