// @vitest-environment jsdom

import { describe, it, expect } from "vitest";

// The barrel re-exports every all-friends component; importing it proves the
// module graph (framer-motion, react-router-dom, react-window, ...) loads.
// PageHeader's FaArrowLeft is missing from the setup-file icon stub, which is
// fine here — the component is only asserted to be defined, never rendered.
import * as components from "../../../../src/components/all-friends";

describe("all-friends components barrel", () => {
  it("re-exports every component", () => {
    const expected = [
      "BackgroundEffects",
      "PageHeader",
      "SearchBar",
      "FriendsPanel",
      "SelfCard",
      "FriendsList",
    ];

    for (const name of expected) {
      expect(typeof components[name]).toBe("function");
    }
    expect(Object.keys(components).sort()).toEqual(expected.sort());
  });
});
