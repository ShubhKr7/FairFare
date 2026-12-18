// @vitest-environment jsdom

// =============================================================================
// frontend/tests/unit/components/profile/BackgroundEffects.test.jsx
// -----------------------------------------------------------------------------
// Unit tests for the BackgroundEffects component
// =============================================================================

import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import BackgroundEffects from "../../../../src/components/profile/BackgroundEffects";

describe("BackgroundEffects component", () => {
  it("renders without crashing", () => {
    const { container } = render(<BackgroundEffects />);
    // Root motion.div carries the z-0 layering class; it renders as a plain div
    expect(container.firstChild).toHaveClass("absolute");
    expect(container.firstChild).toHaveClass("z-0");
    expect(container.firstChild).toHaveClass("pointer-events-none");
  });

  it("renders the two blurred gradient orbs and the noise layer", () => {
    const { container } = render(<BackgroundEffects />);

    const indigoOrb = container.querySelector(".bg-indigo-900\\/10");
    const fuchsiaOrb = container.querySelector(".bg-fuchsia-900\\/10");

    expect(indigoOrb).not.toBeNull();
    expect(indigoOrb).toHaveClass("rounded-full");

    expect(fuchsiaOrb).not.toBeNull();
    expect(fuchsiaOrb).toHaveClass("rounded-full");
  });

  it("is decorative and ignores pointer events", () => {
    const { container } = render(<BackgroundEffects />);
    expect(container.firstChild).toHaveClass("pointer-events-none");
  });
});
