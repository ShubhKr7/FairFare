import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import ActionButton from "../../../../src/components/public-profile/ActionButton";
import React from "react";

describe("ActionButton", () => {
  const onClick = vi.fn();

  it("should render Login to Connect when no currentUserId", () => {
    render(<ActionButton currentUserId={null} onClick={onClick} />);
    expect(screen.getByText("Login to Connect")).toBeInTheDocument();
  });

  it("should render Yes, it's you! when user is self", () => {
    render(<ActionButton currentUserId="me" userId="me" onClick={onClick} />);
    expect(screen.getByText("Yes, it's you!")).toBeInTheDocument();
    expect(screen.getByRole("button")).toBeDisabled();
  });

  it("should render Remove Connection when already friends", () => {
    render(<ActionButton currentUserId="me" userId="other" isFriend={true} onClick={onClick} />);
    expect(screen.getByText("Remove Connection")).toBeInTheDocument();
  });

  it("should render Request Sent when request is sent", () => {
    render(<ActionButton currentUserId="me" userId="other" requestSent={true} onClick={onClick} />);
    expect(screen.getByText("Request Sent")).toBeInTheDocument();
    expect(screen.getByRole("button")).toBeDisabled();
  });

  it("should render Add to Network when not friends", () => {
    render(<ActionButton currentUserId="me" userId="other" isFriend={false} requestSent={false} onClick={onClick} />);
    expect(screen.getByText("Add to Network")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button"));
    expect(onClick).toHaveBeenCalled();
  });
});
