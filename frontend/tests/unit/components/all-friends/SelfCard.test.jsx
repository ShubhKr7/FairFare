// @vitest-environment jsdom

import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import SelfCard from "../../../../src/components/all-friends/SelfCard";

const navigate = vi.fn();

describe("SelfCard", () => {
  it("shows the profile photo when profilePhotoUrl is set", () => {
    render(<SelfCard user={{ username: "alice", profilePhotoUrl: "alice.jpg" }} navigate={navigate} />);

    expect(screen.getByAltText("Your profile")).toHaveAttribute("src", "alice.jpg");
    expect(screen.getByText("alice")).toBeInTheDocument();
    expect(screen.getByText("YOU")).toBeInTheDocument();
    expect(screen.getByText("Personal Expenses")).toBeInTheDocument();
  });

  it("shows initials for a multi-word username when no photo is set", () => {
    render(<SelfCard user={{ username: "Ada Lovelace" }} navigate={navigate} />);

    expect(screen.getByText("AL")).toBeInTheDocument();
    expect(screen.queryByAltText("Your profile")).toBeNull();
  });

  it("shows a single initial for a one-word username", () => {
    render(<SelfCard user={{ username: "bob" }} navigate={navigate} />);

    expect(screen.getByText("B")).toBeInTheDocument();
  });

  it("falls back to U when the username is undefined", () => {
    render(<SelfCard user={null} navigate={navigate} />);

    expect(screen.getByText("U")).toBeInTheDocument();
  });

  it("navigates to the personal expenses page when clicked", async () => {
    render(<SelfCard user={{ username: "alice" }} navigate={navigate} />);

    await userEvent.click(screen.getByText("alice"));

    expect(navigate).toHaveBeenCalledWith("/personal-expenses");
  });
});
