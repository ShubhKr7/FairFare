// @vitest-environment jsdom

import { describe, it, expect, vi } from "vitest";
import React from "react";
import { render, screen } from "@testing-library/react";

// The global setup.js react-icons/fa stub does not include FaArrowLeft,
// which PageHeader uses — add a per-file override.
vi.mock("react-icons/fa", () => ({
  FaArrowLeft: (props) =>
    React.createElement("svg", { "data-testid": "fa-arrow-left", ...props }),
}));

import PageHeader from "../../../../src/components/all-friends/PageHeader";

describe("PageHeader", () => {
  it("renders the heading and back button", () => {
    render(<PageHeader handleBack={vi.fn()} />);

    expect(screen.getByText("Your Contacts")).toBeInTheDocument();
    const back = screen.getByTitle("Back to Dashboard");
    expect(back.tagName).toBe("BUTTON");
    expect(back.querySelector('[data-testid="fa-arrow-left"]')).toBeInTheDocument();
  });

  it("calls handleBack when the back button is clicked", () => {
    const handleBack = vi.fn();
    render(<PageHeader handleBack={handleBack} />);

    screen.getByTitle("Back to Dashboard").click();

    expect(handleBack).toHaveBeenCalledTimes(1);
  });
});
