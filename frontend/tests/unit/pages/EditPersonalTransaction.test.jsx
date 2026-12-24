// =============================================================================
// frontend/tests/unit/pages/EditPersonalTransaction.test.jsx
// -----------------------------------------------------------------------------
// Unit tests for the EditPersonalTransaction page (wiring + props)
// =============================================================================

// @vitest-environment jsdom

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import React from "react";
import { render, screen, cleanup } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";

// ---------------------------------------------------------------------------
// Hoisted mutable state — lets each test configure the mocked hooks
// ---------------------------------------------------------------------------
const {
  state,
  mockNavigate,
  mockLocation,
} = vi.hoisted(() => {
  const state = {
    form: { description: "Coffee", amount: "100", date: "2026-01-01", time: "10:00" },
    setForm: vi.fn(),
    successOverlay: false,
    setSuccessOverlay: vi.fn(),
    errorOverlay: null,
    setErrorOverlay: vi.fn(),
    isLoading: false,
    setIsLoading: vi.fn(),
    originalExpense: { _id: "exp_1", title: "Coffee", amount: 100 },
    handleSave: vi.fn(),
  };

  const mockNavigate = vi.fn();
  const mockLocation = { state: { originalExpense: state.originalExpense } };

  return { state, mockNavigate, mockLocation };
});

// ---------------------------------------------------------------------------
// Module mocks
// ---------------------------------------------------------------------------
vi.mock("react-router-dom", () => ({
  useNavigate: () => mockNavigate,
  useLocation: () => mockLocation,
}));

vi.mock("../../../src/utils/api", () => ({
  default: { put: vi.fn() },
}));

vi.mock("../../../src/hooks/edit-personal-transaction/useEditPersonalTransactionStates", () => ({
  useEditPersonalTransactionStates: () => ({
    useFormState: { form: state.form, setForm: state.setForm },
    useOverlayState: {
      successOverlay: state.successOverlay,
      setSuccessOverlay: state.setSuccessOverlay,
      errorOverlay: state.errorOverlay,
      setErrorOverlay: state.setErrorOverlay,
    },
    useLoadingState: { isLoading: state.isLoading, setIsLoading: state.setIsLoading },
  }),
}));

vi.mock("../../../src/controllers/edit-personal-transaction", () => ({
  useInitEffects: vi.fn((handleScrollTop) => {
    // We can call it here to cover the handleScrollTop function in the page
    if (typeof handleScrollTop === "function") {
      handleScrollTop();
    }
  }),
  useSave: vi.fn(() => ({ handleSave: state.handleSave })),
}));

vi.mock("../../../src/components/edit-personal-transaction", () => ({
  SuccessOverlay: ({ successOverlay, form }) =>
    React.createElement("div", { "data-testid": "success-overlay" },
      successOverlay ? `Success: ${form.description}` : "No Success"),
  ErrorOverlay: ({ errorOverlay, setErrorOverlay }) =>
    React.createElement("div", { "data-testid": "error-overlay", onClick: () => setErrorOverlay(null) },
      errorOverlay || "No Error"),
  Header: ({ navigate }) =>
    React.createElement("header", { "data-testid": "header", onClick: () => navigate(-1) }, "Header"),
  ExpenseForm: ({ form, setForm, handleSave, isLoading }) =>
    React.createElement("div", { "data-testid": "expense-form" }, [
      React.createElement("span", { key: "desc" }, form.description),
      React.createElement("button", { key: "save", onClick: handleSave, disabled: isLoading }, "Save"),
    ]),
  BackgroundFx: () => React.createElement("div", { "data-testid": "background-fx" }, "BG"),
}));

import EditPersonalTransaction from "../../../src/pages/EditPersonalTransaction";

describe("EditPersonalTransaction page", () => {
  let scrollToSpy;

  beforeEach(() => {
    vi.clearAllMocks();
    scrollToSpy = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  const renderPage = () => render(React.createElement(EditPersonalTransaction));

  it("renders all major regions and components", () => {
    renderPage();
    expect(screen.getByTestId("success-overlay")).toBeInTheDocument();
    expect(screen.getByTestId("error-overlay")).toBeInTheDocument();
    expect(screen.getByTestId("background-fx")).toBeInTheDocument();
    expect(screen.getByTestId("header")).toBeInTheDocument();
    expect(screen.getByTestId("expense-form")).toBeInTheDocument();
  });

  it("passes the correct props to the components", () => {
    state.form = { description: "Prop Test", amount: "50" };
    state.successOverlay = true;
    state.errorOverlay = "Error Msg";
    state.isLoading = true;

    renderPage();

    expect(screen.getByText("Success: Prop Test")).toBeInTheDocument();
    expect(screen.getByText("Error Msg")).toBeInTheDocument();
    expect(screen.getByText("Prop Test")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();
  });

  it("executes handleScrollTop via useInitEffects", () => {
    renderPage();
    // The mock for useInitEffects calls the first argument (handleScrollTop)
    expect(scrollToSpy).toHaveBeenCalledWith({
      top: 0,
      left: 0,
      behavior: "smooth",
    });
  });

  it("handles the case where location state is missing (originalExpense is undefined)", () => {
    const originalLocation = mockLocation.state;
    mockLocation.state = null;

    renderPage();

    // Should not crash, originalExpense will be undefined
    expect(screen.getByTestId("expense-form")).toBeInTheDocument();

    mockLocation.state = originalLocation;
  });
});
