// =============================================================================
// frontend/tests/unit/ui/SpotLight.test.jsx
// -----------------------------------------------------------------------------
// UNIT tests for frontend/src/ui/SpotLight.jsx — the SpotlightCard component:
// mouse tracking (spotlight position), focus/blur and enter/leave opacity
// state, and the guard that ignores mousemove while the card is focused.
//
// jsdom getBoundingClientRect() returns zeros, so e.clientX/clientY map
// 1:1 into the radial-gradient position.
//
// jsdom's CSSOM normalizes the `background` shorthand by appending a default
// color layer, so gradient assertions read the clean `backgroundImage`
// longhand instead (the gradient is stored on background-image when assigned
// through the shorthand).
// =============================================================================

// @vitest-environment jsdom

import { describe, it, expect } from "vitest";
import React from "react";
import { render, fireEvent } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import SpotlightCard from "../../../src/ui/SpotLight";

const COLOR = "rgba(255, 255, 255, 0.25)";
const gradientAt = (x, y, color = COLOR) =>
  `radial-gradient(circle at ${x}px ${y}px, ${color}, transparent 80%)`;

function renderCard(props = {}) {
  const utils = render(
    <SpotlightCard {...props}>
      <p>card content</p>
    </SpotlightCard>
  );
  const outer = utils.container.firstChild;
  const inner = outer.querySelector(".pointer-events-none");
  return { ...utils, outer, inner };
}

describe("SpotlightCard — rendering", () => {
  it("renders children with default props and the default spotlight layer style", () => {
    const { outer, inner } = renderCard();
    expect(outer).toHaveClass(
      "relative",
      "rounded-3xl",
      "border",
      "border-neutral-800",
      "bg-neutral-900",
      "overflow-hidden",
      "p-8"
    );
    expect(inner.style.opacity).toBe("0");
    expect(inner.style.backgroundImage).toBe(gradientAt(0, 0));
    expect(inner).toHaveClass("absolute", "inset-0", "transition-opacity");
    expect(outer.textContent).toContain("card content");
  });

  it("merges a custom className onto the card", () => {
    const { outer } = renderCard({ className: "my-custom" });
    expect(outer).toHaveClass("my-custom");
  });

  it("uses a custom spotlightColor in the gradient", () => {
    const { inner } = renderCard({
      spotlightColor: "rgba(10, 20, 30, 0.9)",
    });
    expect(inner.style.backgroundImage).toBe(
      gradientAt(0, 0, "rgba(10, 20, 30, 0.9)")
    );
  });
});

describe("SpotlightCard — mouse tracking", () => {
  it("updates the spotlight position on mousemove", () => {
    const { outer, inner } = renderCard();
    fireEvent.mouseMove(outer, { clientX: 120, clientY: 80 });
    expect(inner.style.backgroundImage).toBe(gradientAt(120, 80));
  });

  it("ignores mousemove while focused, then tracks again after blur", () => {
    const { outer, inner } = renderCard();
    fireEvent.mouseMove(outer, { clientX: 120, clientY: 80 });

    fireEvent.focus(outer);
    expect(inner.style.opacity).toBe("0.6");
    // guarded: position must stay at 120px 80px
    fireEvent.mouseMove(outer, { clientX: 300, clientY: 200 });
    expect(inner.style.backgroundImage).toBe(gradientAt(120, 80));

    fireEvent.blur(outer);
    expect(inner.style.opacity).toBe("0");
    fireEvent.mouseMove(outer, { clientX: 300, clientY: 200 });
    expect(inner.style.backgroundImage).toBe(gradientAt(300, 200));
  });
});

describe("SpotlightCard — enter/leave opacity", () => {
  it("raises opacity on mouseenter and clears it on mouseleave", () => {
    const { outer, inner } = renderCard();
    fireEvent.mouseEnter(outer);
    expect(inner.style.opacity).toBe("0.6");
    fireEvent.mouseLeave(outer);
    expect(inner.style.opacity).toBe("0");
  });

  it("handles a full interaction sequence", () => {
    const { outer, inner } = renderCard();
    fireEvent.mouseEnter(outer);
    fireEvent.mouseMove(outer, { clientX: 40, clientY: 60 });
    expect(inner.style.opacity).toBe("0.6");
    expect(inner.style.backgroundImage).toContain("40px 60px");
    fireEvent.mouseLeave(outer);
    expect(inner.style.opacity).toBe("0");
  });
});
