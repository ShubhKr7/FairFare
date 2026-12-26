// @vitest-environment jsdom
// =============================================================================
// tests/unit/components/login/PasswordField.test.jsx
// -----------------------------------------------------------------------------
// Controlled password input with a show/hide toggle: covers both toggle
// states (input type + button label) and character changes.
// =============================================================================

import { describe, it, expect, vi } from "vitest";
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";

// FaEye / FaEyeSlash are not covered by the global react-icons/fa mock in
// tests/setup.js, so provide local mocks for this file only.
vi.mock("react-icons/fa", () => ({
  FaEye: (props) =>
    React.createElement("svg", { "data-testid": "fa-eye-icon", ...props }),
  FaEyeSlash: (props) =>
    React.createElement("svg", { "data-testid": "fa-eye-slash-icon", ...props }),
}));

import { PasswordField } from "../../../../src/components/login/PasswordField";

const baseProps = {
  value: "",
  onChange: vi.fn(),
  showPassword: false,
  onToggleShowPassword: vi.fn(),
};

describe("PasswordField", () => {
  it("renders a masked input with a Show password button by default", () => {
    render(<PasswordField {...baseProps} />);

    const input = screen.getByPlaceholderText("••••••••");
    expect(input).toHaveAttribute("name", "password");
    expect(input).toHaveAttribute("type", "password");
    expect(
      screen.getByRole("button", { name: "Show password" })
    ).toBeInTheDocument();
  });

  it("switches to a plain-text input when the password is shown", () => {
    const onChange = vi.fn();
    render(
      <PasswordField
        value="secret"
        onChange={onChange}
        showPassword
        onToggleShowPassword={() => {}}
      />
    );

    const input = screen.getByPlaceholderText("••••••••");
    expect(input).toHaveAttribute("type", "text");
    expect(input).toHaveValue("secret");
    expect(
      screen.getByRole("button", { name: "Hide password" })
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Show password" })).toBeNull();
  });

  it("reports typed characters through the onChange prop", () => {
    const onChange = vi.fn();
    render(
      <PasswordField
        value=""
        onChange={onChange}
        showPassword={false}
        onToggleShowPassword={() => {}}
      />
    );

    fireEvent.change(screen.getByPlaceholderText("••••••••"), {
      target: { value: "secret" },
    });

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith("secret");
  });

  it("fires the toggle handler when the eye button is clicked", () => {
    const onToggleShowPassword = vi.fn();
    render(
      <PasswordField
        value=""
        onChange={vi.fn()}
        showPassword={false}
        onToggleShowPassword={onToggleShowPassword}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "Show password" }));

    expect(onToggleShowPassword).toHaveBeenCalledTimes(1);
  });
});
