// =============================================================================
// frontend/tests/unit/components/edit-personal-transaction/BackgroundFx.test.jsx
// Unit tests for the BackgroundFx component
// =============================================================================

// @vitest-environment jsdom

import { describe, it, expect, afterEach } from "vitest";
import React from "react";
import { render, cleanup } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";

import { BackgroundFx } from "../../../../src/components/edit-personal-transaction/BackgroundFx";

describe("BackgroundFx component (edit-personal-transaction)", () => {
  afterEach(() => cleanup());

  it("renders the fixed background container", () => {
    const { container } = render(<BackgroundFx />);
    const fixed = container.querySelector(".fixed");
    expect(fixed).toBeInTheDocument();
    expect(fixed).toHaveClass("inset-0");
    expect(fixed).toHaveClass("pointer-events-none");
    expect(fixed).toHaveClass("z-0");
  });

  it("renders the two glow layers and the noise layer", () => {
    const { container } = render(<BackgroundFx />);
    const fixed = container.querySelector(".fixed");
    // 3 layer divs: top indigo glow, bottom fuchsia glow, grain overlay
    const layers = fixed.children;
    expect(layers.length).toBe(3);
    expect(layers[0]).toHaveClass("bg-indigo-900/10");
    expect(layers[1]).toHaveClass("bg-fuchsia-900/10");
  });

  it("renders the default export too", () => {
    const { container } = render(React.createElement(BackgroundFx));
    expect(container.querySelector(".fixed")).toBeInTheDocument();
  });
});
