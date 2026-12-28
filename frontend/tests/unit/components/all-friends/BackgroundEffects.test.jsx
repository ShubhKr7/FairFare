// @vitest-environment jsdom

import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";

import BackgroundEffects from "../../../../src/components/all-friends/BackgroundEffects";

describe("BackgroundEffects", () => {
  it("renders the fixed noise overlay layer", () => {
    const { container } = render(<BackgroundEffects />);

    const overlay = container.firstChild;
    expect(overlay).toBeInstanceOf(HTMLDivElement);
    expect(overlay).toHaveClass("fixed");
    expect(overlay).toHaveClass("inset-0");
    expect(overlay).toHaveClass("pointer-events-none");
    expect(overlay).toHaveClass("z-0");
  });
});
