import { render, screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import BrandBadge from "../../../../src/components/public-profile/BrandBadge";
import React from "react";

describe("BrandBadge", () => {
  it("should render logo and text", () => {
    render(<BrandBadge />);
    expect(screen.getByAltText("FairFare")).toBeInTheDocument();
    expect(screen.getByText("FairFare")).toBeInTheDocument();
  });
});
