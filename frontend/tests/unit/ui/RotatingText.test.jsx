// =============================================================================
// frontend/tests/unit/ui/RotatingText.test.jsx
// -----------------------------------------------------------------------------
// UNIT tests for frontend/src/ui/RotatingText.jsx
//
// framer-motion is globally mocked in tests/setup.js (motion.* renders the
// underlying tag; AnimatePresence renders its children as-is), so the
// "currently visible" element is simply the child that AnimatePresence keeps.
// The sr-only span always holds the full current text, which makes it the
// stable assertion target for the visible index.
//
// Coverage goals:
//   - every splitBy branch (characters / words / lines / fallback separator)
//   - Intl.Segmenter present vs absent
//   - every staggerFrom branch (first / last / center / random / numeric)
//   - imperative API (next / previous / jumpTo / reset) incl. loop on/off,
//     boundary no-ops, clamping, and onNext callbacks
//   - auto-rotation interval + cleanup (fake timers)
// =============================================================================

// @vitest-environment jsdom

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import React from "react";
import { render, screen, act } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import RotatingText from "../../../src/ui/RotatingText";

let ref;
let next;

beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers();
  next = vi.fn();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

/** Renders with an imperative ref and returns the ref + RTL helpers. */
function renderWithRef(props = {}) {
  ref = React.createRef();
  const utils = render(
    <RotatingText
      ref={ref}
      texts={["One", "Two", "Three"]}
      auto={false}
      {...props}
    />
  );
  return { ...utils, ref };
}

describe("RotatingText — rendering & split modes", () => {
  it("renders the first text with default props (covers default values)", () => {
    const { container } = renderWithRef({ auto: true });
    // outer motion.span carries the default flex classes
    expect(container.firstChild).toHaveClass(
      "flex",
      "flex-wrap",
      "whitespace-pre-wrap",
      "relative"
    );
    expect(screen.getByText("One")).toBeInTheDocument();
  });

  it("splits by words", () => {
    const { container } = renderWithRef({
      texts: ["Hello World", "Foo"],
      splitBy: "words",
    });
    expect(container.querySelector("div")).toBeInTheDocument();
    expect(screen.getByText("Hello World")).toBeInTheDocument();
  });

  it("splits by lines (flex-col container, lines as elements)", () => {
    const { container } = renderWithRef({
      texts: ["LineA\nLineB", "X"],
      splitBy: "lines",
    });
    // the lines branch applies the flex-col container class to the inner div
    expect(container.querySelector("div")).toHaveClass("flex", "flex-col");
    // the sr-only span always holds the full current text verbatim
    expect(container.querySelector(".sr-only").textContent).toBe(
      "LineA\nLineB"
    );
  });

  it("falls back to a custom splitBy separator", () => {
    renderWithRef({ texts: ["a|b", "c"], splitBy: "|" });
    expect(screen.getByText("a|b")).toBeInTheDocument();
  });

  it("uses Intl.Segmenter when available", () => {
    renderWithRef();
    expect(screen.getByText("One")).toBeInTheDocument();
  });

  it("falls back to Array.from when Intl is missing", () => {
    vi.stubGlobal("Intl", undefined);
    renderWithRef();
    expect(screen.getByText("One")).toBeInTheDocument();
  });

  it("falls back to Array.from when Intl has no Segmenter", () => {
    vi.stubGlobal("Intl", {});
    renderWithRef();
    expect(screen.getByText("One")).toBeInTheDocument();
  });

  it("applies custom classNames to element levels", () => {
    const { container } = renderWithRef({
      mainClassName: "m-x",
      splitLevelClassName: "s-x",
      elementLevelClassName: "e-x",
    });
    expect(container.firstChild).toHaveClass("m-x");
    // word spans carry splitLevelClassName
    expect(container.querySelector(".s-x")).toBeInTheDocument();
    // char spans carry elementLevelClassName
    expect(container.querySelector(".e-x")).toBeInTheDocument();
  });
});

describe("RotatingText — imperative API", () => {
  it("next() advances through the list", () => {
    const { ref } = renderWithRef();
    act(() => ref.current.next());
    expect(screen.getByText("Two")).toBeInTheDocument();
    act(() => ref.current.next());
    expect(screen.getByText("Three")).toBeInTheDocument();
  });

  it("next() wraps to the start when loop=true", () => {
    const { ref } = renderWithRef({ loop: true });
    act(() => ref.current.next());
    act(() => ref.current.next());
    act(() => ref.current.next()); // at last -> wrap to 0
    expect(screen.getByText("One")).toBeInTheDocument();
  });

  it("next() stops at the last text when loop=false", () => {
    const { ref } = renderWithRef({ loop: false });
    act(() => ref.current.next());
    act(() => ref.current.next());
    act(() => ref.current.next()); // boundary: no-op
    expect(screen.getByText("Three")).toBeInTheDocument();
  });

  it("previous() goes back through the list", () => {
    const { ref } = renderWithRef();
    act(() => ref.current.next());
    act(() => ref.current.previous());
    expect(screen.getByText("One")).toBeInTheDocument();
  });

  it("previous() wraps to the last text when loop=true", () => {
    const { ref } = renderWithRef({ loop: true });
    act(() => ref.current.previous()); // 0 -> last
    expect(screen.getByText("Three")).toBeInTheDocument();
  });

  it("previous() stops at the first text when loop=false", () => {
    const { ref } = renderWithRef({ loop: false });
    act(() => ref.current.previous()); // boundary: no-op
    expect(screen.getByText("One")).toBeInTheDocument();
  });

  it("jumpTo() moves to a given index and clamps out-of-range values", () => {
    const { ref } = renderWithRef();
    act(() => ref.current.jumpTo(2));
    expect(screen.getByText("Three")).toBeInTheDocument();
    act(() => ref.current.jumpTo(99)); // clamped to last
    expect(screen.getByText("Three")).toBeInTheDocument();
    act(() => ref.current.jumpTo(-10)); // clamped to first
    expect(screen.getByText("One")).toBeInTheDocument();
    act(() => ref.current.jumpTo(0)); // same index: no-op
    expect(screen.getByText("One")).toBeInTheDocument();
  });

  it("reset() returns to the first text and no-ops when already first", () => {
    const { ref } = renderWithRef();
    act(() => ref.current.next());
    act(() => ref.current.reset());
    expect(screen.getByText("One")).toBeInTheDocument();
    act(() => ref.current.reset()); // already at 0: no-op
    expect(screen.getByText("One")).toBeInTheDocument();
  });

  it("calls onNext whenever the index changes", () => {
    renderWithRef({ onNext: next });
    act(() => ref.current.next());
    expect(next).toHaveBeenCalledTimes(1);
    expect(next).toHaveBeenLastCalledWith(1);
    act(() => ref.current.reset());
    expect(next).toHaveBeenLastCalledWith(0);
  });

  it("does not call onNext when a navigation is a no-op", () => {
    renderWithRef({ onNext: next });
    // already at 0; jumpTo(0) is a no-op
    act(() => ref.current.jumpTo(0));
    expect(next).not.toHaveBeenCalled();
  });
});

describe("RotatingText — staggerFrom branches", () => {
  it.each([
    ["first"],
    ["last"],
    ["center"],
    ["random"],
  ])("staggerFrom=%s computes a delay without crashing", (staggerFrom) => {
    const { container } = renderWithRef({
      texts: ["ab", "c"],
      staggerFrom,
      staggerDuration: 10,
    });
    expect(container.firstChild).toBeInTheDocument();
  });

  it("numeric staggerFrom uses the absolute-distance fallback", () => {
    const { container } = renderWithRef({
      texts: ["ab", "c"],
      staggerFrom: 3,
      staggerDuration: 5,
    });
    expect(container.firstChild).toBeInTheDocument();
  });
});

describe("RotatingText — auto rotation", () => {
  it("rotates automatically on an interval when auto=true", () => {
    renderWithRef({ auto: true, rotationInterval: 1000 });
    expect(screen.getByText("One")).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(1000));
    expect(screen.getByText("Two")).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(1000));
    expect(screen.getByText("Three")).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(1000)); // loop back to One
    expect(screen.getByText("One")).toBeInTheDocument();
  });

  it("does not rotate when auto=false", () => {
    renderWithRef({ auto: false, rotationInterval: 1000 });
    act(() => vi.advanceTimersByTime(5000));
    expect(screen.getByText("One")).toBeInTheDocument();
  });
});

describe("RotatingText — displayName", () => {
  it("is set to RotatingText", () => {
    expect(RotatingText.displayName).toBe("RotatingText");
  });
});
