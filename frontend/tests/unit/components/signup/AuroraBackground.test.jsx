// @vitest-environment jsdom
// =============================================================================
// tests/unit/components/signup/AuroraBackground.test.jsx
// -----------------------------------------------------------------------------
// Purely decorative background — two gradient orbs, a grain overlay and the
// inline keyframes. No props, no interaction.
// =============================================================================

import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";

import { AuroraBackground } from "../../../../src/components/signup/AuroraBackground";

describe("AuroraBackground", () => {
  it("renders the orbs, the grain overlay and the pulse keyframes", () => {
    const { container } = render(<AuroraBackground />);

    const layers = container.querySelectorAll(".animate-pulse-slow");
    expect(layers).toHaveLength(2);
    // One orb carries the 1s delay.
    expect(layers[1].className).toContain("delay-1000");

    const grain = container.querySelector(
      "div[class*='grainy-gradients.vercel.app']"
    );
    expect(grain).not.toBeNull();

    const style = container.querySelector("style");
    expect(style).not.toBeNull();
    expect(style.textContent).toContain("@keyframes pulse-slow");
    expect(style.textContent).toContain(".animate-pulse-slow");
    expect(style.textContent).toContain("animation: pulse-slow 8s ease-in-out infinite");
  });
});
