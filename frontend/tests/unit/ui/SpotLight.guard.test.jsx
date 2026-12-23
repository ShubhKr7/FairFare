// =============================================================================
// frontend/tests/unit/ui/SpotLight.guard.test.jsx
// -----------------------------------------------------------------------------
// Covers the defensive `if (!divRef.current || isFocused) return;` guard in
// SpotLight.jsx where divRef.current is still falsy. This branch is only
// reachable when the ref is never attached to a DOM node, so we mock React's
// useRef to return a shared object whose `current` is getter-only (always
// null) with a no-op setter — React's `ref.current = node` assignment is then
// absorbed without throwing, leaving `current` null for the whole render.
//
// Gradient assertions read the clean `backgroundImage` longhand (jsdom's
// CSSOM appends a default color layer to the `background` shorthand).
// =============================================================================

// @vitest-environment jsdom

import { describe, it, expect, vi } from "vitest";
import React from "react";
import { render, fireEvent } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import SpotlightCard from "../../../src/ui/SpotLight";

// A shared holder returned by every mocked useRef call. The no-op setter means
// React's ref attachment (`holder.current = node`) is a harmless no-op; the
// getter means any read of `holder.current` resolves to null.
const nullHolder = { current: null };
Object.defineProperty(nullHolder, "current", {
  get: () => null,
  set: () => {},
  configurable: true,
  enumerable: true,
});

vi.mock("react", async () => {
  const actual = await vi.importActual("react");
  return { ...actual, useRef: () => nullHolder };
});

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

describe("SpotlightCard — !divRef.current guard", () => {
  it("returns early from handleMouseMove when divRef.current is null", () => {
    const { outer, inner } = renderCard();

    // With the ref forced to null, mousemove must hit the early return and
    // the gradient position must stay at its initial 0px 0px.
    fireEvent.mouseMove(outer, { clientX: 500, clientY: 500 });
    expect(inner.style.backgroundImage).toBe(
      "radial-gradient(circle at 0px 0px, rgba(255, 255, 255, 0.25), transparent 80%)"
    );
    expect(inner.style.opacity).toBe("0");
  });

  it("still raises opacity on mouseenter even with a null ref", () => {
    const { outer, inner } = renderCard();

    fireEvent.mouseEnter(outer);
    expect(inner.style.opacity).toBe("0.6");
    fireEvent.mouseMove(outer, { clientX: 10, clientY: 20 });
    // guarded: position unchanged
    expect(inner.style.backgroundImage).toContain("0px 0px");
  });
});
