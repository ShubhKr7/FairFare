import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import ProfileCard from "../../../../src/components/public-profile/ProfileCard";
import React from "react";

describe("ProfileCard", () => {
  const props = {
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
  };

  it("should render all sub-components", () => {
    render(<ProfileCard {...props} />);
    expect(screen.getAllByText("testuser")[0]).toBeInTheDocument();
    expect(screen.getByText("test@test.com")).toBeInTheDocument();
    expect(screen.getByText("Add to Network")).toBeInTheDocument();
    expect(screen.getByText("Secured by FairFare")).toBeInTheDocument();
  });

  it("should handle photo click", () => {
    render(<ProfileCard {...props} />);
    fireEvent.click(screen.getByAltText("Profile"));
    expect(props.onShowPhotoToggle).toHaveBeenCalledWith(true);
  });

  it("should handle primary action click", () => {
    render(<ProfileCard {...props} />);
    fireEvent.click(screen.getByText("Add to Network"));
    expect(props.onPrimaryAction).toHaveBeenCalled();
  });
});
