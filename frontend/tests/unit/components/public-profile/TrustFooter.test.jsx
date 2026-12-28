import { render, screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import TrustFooter from "../../../../src/components/public-profile/TrustFooter";
import React from "react";

describe("TrustFooter", () => {
  it("should render trust text", () => {
    render(<TrustFooter />);
    expect(screen.getByText("Secured by FairFare")).toBeInTheDocument();
  });
});
