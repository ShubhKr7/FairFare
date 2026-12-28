import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import TopNavigation from "../../../../src/components/public-profile/TopNavigation";
import React from "react";

describe("TopNavigation", () => {
  const onBackClick = vi.fn();
  const onShareClick = vi.fn();

  it("should render and handle clicks", () => {
    render(<TopNavigation onBackClick={onBackClick} onShareClick={onShareClick} />);

    fireEvent.click(screen.getByText("Back"));
    expect(onBackClick).toHaveBeenCalled();

    const buttons = screen.getAllByRole("button");
    fireEvent.click(buttons[1]); // Share button
    expect(onShareClick).toHaveBeenCalled();
  });
});
