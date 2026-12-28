import { render, screen } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import DataFields from "../../../../src/components/public-profile/DataFields";
import React from "react";

describe("DataFields", () => {
  it("should render username and email fields", () => {
    render(<DataFields username="testuser" email="test@test.com" onCopy={vi.fn()} />);
    expect(screen.getByText("testuser")).toBeInTheDocument();
    expect(screen.getByText("test@test.com")).toBeInTheDocument();
    expect(screen.getByText("Username")).toBeInTheDocument();
    expect(screen.getByText("Email Address")).toBeInTheDocument();
  });
});
