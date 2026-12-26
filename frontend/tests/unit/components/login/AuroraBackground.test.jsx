// @vitest-environment jsdom
// =============================================================================
// tests/unit/components/login/AuroraBackground.test.jsx
// -----------------------------------------------------------------------------
// Renders the decorative aurora: two pulsing orbs, a grain overlay and the
// inline pulse-slow keyframes.
// =============================================================================

import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import { AuroraBackground } from "../../../../src/components/login/AuroraBackground";

describe("AuroraBackground", () => {
  it("renders both pulsing orbs", () => {
    const { container } = render(<AuroraBackground />);

    const orbs = container.querySelectorAll(".animate-pulse-slow");
    expect(orbs).toHaveLength(2);
    expect(orbs[0].className).toContain("top-[-20%]");
    expect(orbs[1].className).toContain("bottom-[-20%]");
  });

  it("renders the starfield grain overlay", () => {
    const { container } = render(<AuroraBackground />);

    const grain = container.querySelectorAll("div");
    const grainLayer = Array.from(grain).find((el) =>
      el.className.includes("opacity-[0.05]")
    );
    expect(grainLayer).toBeDefined();
  });

  it("embeds the pulse-slow keyframes", () => {
    const { container } = render(<AuroraBackground />);

    const style = container.querySelector("style");
    expect(style).toBeInTheDocument();
    expect(style.textContent).toContain("@keyframes pulse-slow");
    expect(style.textContent).toContain(
      "animation: pulse-slow 8s ease-in-out infinite"
    );
  });
});
