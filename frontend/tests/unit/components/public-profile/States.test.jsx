import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import LoadingState from "../../../../src/components/public-profile/LoadingState";
import ErrorState from "../../../../src/components/public-profile/ErrorState";
import React from "react";

describe("LoadingState", () => {
  it("should render loading text", () => {
    render(<LoadingState />);
    expect(screen.getByText("Loading Profile...")).toBeInTheDocument();
  });
});

describe("ErrorState", () => {
  it("should render error message and handle return click", () => {
    const onReturnClick = vi.fn();
    render(<ErrorState onReturnClick={onReturnClick} />);

    expect(screen.getByText("User Not Found")).toBeInTheDocument();
    fireEvent.click(screen.getByText("Return to Dashboard"));
    expect(onReturnClick).toHaveBeenCalled();
  });
});
