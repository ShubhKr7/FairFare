// @vitest-environment jsdom
// =============================================================================
// tests/unit/components/signup/PasswordField.test.jsx
// -----------------------------------------------------------------------------
// Password input with the show/hide toggle. The toggle button carries no
// text, so the visibility state is read through the mocked eye icons;
// FaEye / FaEyeSlash are not in the global react-icons stub, hence the
// local mock here.
// =============================================================================

import { describe, it, expect, vi } from "vitest";
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";

vi.mock("react-icons/fa", () => ({
  FaEye: () => React.createElement("svg", { "data-testid": "fa-eye-icon" }),
  FaEyeSlash: () =>
    React.createElement("svg", { "data-testid": "fa-eye-slash-icon" }),
}));

import { PasswordField } from "../../../../src/components/signup/PasswordField";

describe("PasswordField", () => {
  it("hides the password by default and shows the closed-eye icon", () => {
    const onChange = vi.fn();
    render(
      <PasswordField
        value="secret"
        onChange={onChange}
        showPassword={false}
        onToggleShowPassword={vi.fn()}
      />
    );

    const input = screen.getByPlaceholderText("••••••••");
    expect(input).toHaveAttribute("type", "password");
    expect(input).toHaveValue("secret");
    expect(screen.getByTestId("fa-eye-icon")).toBeInTheDocument();
    expect(screen.queryByTestId("fa-eye-slash-icon")).toBeNull();
  });

  it("switches to text mode and the slashed-eye icon when shown", () => {
    const onToggleShowPassword = vi.fn();
    render(
      <PasswordField
        value="secret"
        onChange={vi.fn()}
        showPassword
        onToggleShowPassword={onToggleShowPassword}
      />
    );

    const input = screen.getByRole("textbox");
    expect(input).toHaveAttribute("type", "text");
    expect(screen.getByTestId("fa-eye-slash-icon")).toBeInTheDocument();
    expect(screen.queryByTestId("fa-eye-icon")).toBeNull();

    // The toggle is a type=button — it must not submit a form.
    fireEvent.click(screen.getByTestId("fa-eye-slash-icon"));
    expect(onToggleShowPassword).toHaveBeenCalledTimes(1);
  });

  it("trims the typed value before reporting it", () => {
    const onChange = vi.fn();
    render(
      <PasswordField
        value=""
        onChange={onChange}
        showPassword={false}
        onToggleShowPassword={vi.fn()}
      />
    );

    fireEvent.change(screen.getByPlaceholderText("••••••••"), {
      target: { value: "  hunter2  " },
    });

    expect(onChange).toHaveBeenCalledWith("hunter2");
  });
});
