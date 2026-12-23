// =============================================================================
// frontend/tests/unit/components/edit-personal-transaction/index.test.js
// Barrel re-export smoke test
// =============================================================================

// @vitest-environment jsdom

import { describe, it, expect } from "vitest";
import * as barrel from "../../../../src/components/edit-personal-transaction";

describe("edit-personal-transaction component barrel", () => {
  it("re-exports all five components", () => {
    expect(typeof barrel.SuccessOverlay).toBe("function");
    expect(typeof barrel.ErrorOverlay).toBe("function");
    expect(typeof barrel.Header).toBe("function");
    expect(typeof barrel.ExpenseForm).toBe("function");
    expect(typeof barrel.BackgroundFx).toBe("function");
  });
});
