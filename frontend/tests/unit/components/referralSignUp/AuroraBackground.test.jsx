// @vitest-environment jsdom
// =============================================================================
// tests/unit/components/referralSignUp/AuroraBackground.test.jsx
// -----------------------------------------------------------------------------
// The decorative aurora background: two blurred orbs plus a noise overlay.
// =============================================================================

import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { AuroraBackground } from "../../../../src/components/referralSignUp/AuroraBackground";

describe("AuroraBackground", () => {
  it("renders the two gradient orbs and the noise overlay", () => {
    const { container } = render(<AuroraBackground />);

    expect(container.querySelectorAll(".blur-\\[120px\\]")).toHaveLength(2);
    expect(
      container.querySelector(
        "div[class*='grainy-gradients.vercel.app/noise.svg']"
      )
    ).toBeInTheDocument();
  });

  it("injects the pulse-slow keyframes", () => {
    const { container } = render(<AuroraBackground />);

    const style = container.querySelector("style");
    expect(style).toBeInTheDocument();
    expect(style.textContent).toContain("pulse-slow");
    expect(style.textContent).toContain("animation");
  });
});
