import { render, screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import UserInfo from "../../../../src/components/public-profile/UserInfo";
import React from "react";

describe("UserInfo", () => {
  it("should render username", () => {
    render(<UserInfo username="testuser" />);
    expect(screen.getByText("testuser")).toBeInTheDocument();
  });

  it("should render Unknown User if username is missing", () => {
    render(<UserInfo username="" />);
    expect(screen.getByText("Unknown User")).toBeInTheDocument();
  });
});
