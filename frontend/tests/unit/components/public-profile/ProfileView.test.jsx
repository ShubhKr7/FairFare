import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import ProfileView from "../../../../src/components/public-profile/ProfileView";
import React from "react";

describe("ProfileView", () => {
  const props = {
    onBackClick: vi.fn(),
    onShareClick: vi.fn(),
    profilePhotoUrl: "url",
    username: "testuser",
    email: "test@test.com",
    onShowPhotoToggle: vi.fn(),
    onCopy: vi.fn(),
    currentUserId: "me",
    userId: "user1",
    isFriend: false,
    requestSent: false,
    onPrimaryAction: vi.fn(),
    fromTransactions: false,
    showPhoto: false,
    onClosePhoto: vi.fn(),
  };

  it("should render all main sections", () => {
    render(<ProfileView {...props} />);

    expect(screen.getAllByText("testuser")[0]).toBeInTheDocument();
    expect(screen.getAllByText("test@test.com")[0]).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Add to Network/i })).toBeInTheDocument();
  });

  it("should handle back and share clicks", () => {
    render(<ProfileView {...props} />);

    fireEvent.click(screen.getByText("Back"));
    expect(props.onBackClick).toHaveBeenCalled();

    const buttons = screen.getAllByRole("button");
    // TopNavigation has Back and Share buttons
    // The share button is the second button in the document
    fireEvent.click(buttons[1]);
    expect(props.onShareClick).toHaveBeenCalled();
  });
});
