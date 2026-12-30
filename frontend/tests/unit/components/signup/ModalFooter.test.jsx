// @vitest-environment jsdom
// =============================================================================
// tests/unit/components/signup/ModalFooter.test.jsx
// -----------------------------------------------------------------------------
// Modal footer — a single "Close" button.
// =============================================================================

import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";

import { ModalFooter } from "../../../../src/components/signup/ModalFooter";

describe("ModalFooter", () => {
  it("renders the Close button and fires onClose", () => {
    const onClose = vi.fn();
    render(<ModalFooter onClose={onClose} />);

    const button = screen.getByRole("button", { name: "Close" });
    fireEvent.click(button);
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
