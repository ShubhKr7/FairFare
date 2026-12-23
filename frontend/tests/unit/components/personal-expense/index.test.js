// =============================================================================
// frontend/tests/unit/components/personal-expense/index.test.js
// Smoke test for the personal-expense barrel module
// =============================================================================

// @vitest-environment jsdom

import { describe, it, expect } from "vitest";
import {
  SuccessOverlay,
  DeleteOverlay,
  Header,
  StreamArea,
  CommandBar,
  DeleteConfirmModal,
  EditExpenseModal,
  VoiceListening,
  VoiceProcessing,
} from "../../../../src/components/personal-expense";

describe("personal-expense barrel module", () => {
  it("re-exports all nine components", () => {
    expect(typeof SuccessOverlay).toBe("function");
    expect(typeof DeleteOverlay).toBe("function");
    expect(typeof Header).toBe("function");
    expect(typeof StreamArea).toBe("function");
    expect(typeof CommandBar).toBe("function");
    expect(typeof DeleteConfirmModal).toBe("function");
    expect(typeof EditExpenseModal).toBe("function");
    expect(typeof VoiceListening).toBe("function");
    expect(typeof VoiceProcessing).toBe("function");
  });
});
