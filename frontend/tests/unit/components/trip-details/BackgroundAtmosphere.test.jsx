// @vitest-environment jsdom

// =============================================================================
// Unit tests for BackgroundAtmosphere component
// =============================================================================

import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { BackgroundAtmosphere } from "../../../../src/components/trip-details";

describe("BackgroundAtmosphere", () => {
  it("should render the fixed container with atmosphere elements", () => {
    const { container } = render(<BackgroundAtmosphere />);

    const fixed = container.querySelector(".fixed");
    expect(fixed).toHaveClass("inset-0");
    expect(fixed).toHaveClass("pointer-events-none");
    expect(fixed).toHaveClass("z-0");
  });

  it("should render gradient elements", () => {
    const { container } = render(<BackgroundAtmosphere />);

    const atmosphere = container.querySelector(".fixed");
    expect(atmosphere).toBeInTheDocument();

    const gradientDots = atmosphere.querySelectorAll("div");
    expect(gradientDots.length).toBeGreaterThanOrEqual(3);
  });

  it("should have correct z-index styling", () => {
    const { container } = render(<BackgroundAtmosphere />);

    const atmosphere = container.querySelector(".fixed");
    expect(atmosphere).toHaveClass("z-0");
  });

  it("should have pointer-events-none class", () => {
    const { container } = render(<BackgroundAtmosphere />);

    const atmosphere = container.querySelector(".fixed");
    expect(atmosphere).toHaveClass("pointer-events-none");
  });
});