// @vitest-environment jsdom
// =============================================================================
// tests/unit/components/signup/UsernameField.test.jsx
// -----------------------------------------------------------------------------
// Full-name / username input with the real-time availability hint. Three
// hint states: checking, available, taken (and none of them when
// usernameAvailable is null).
// =============================================================================

import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";

import { UsernameField } from "../../../../src/components/signup/UsernameField";

const makeProps = (overrides = {}) => ({
  value: "",
  onChange: vi.fn(),
  checkingUsername: false,
  usernameAvailable: null,
  ...overrides,
});

describe("UsernameField", () => {
  it("renders the input with the controlled value and trims changes", () => {
    const onChange = vi.fn();
    render(
      <UsernameField {...makeProps({ value: "John", onChange })} />
    );

    const input = screen.getByRole("textbox");
    expect(input).toHaveAttribute("placeholder", "John Doe");
    expect(input).toHaveValue("John");
    expect(screen.getByText("Full Name")).toBeInTheDocument();

    fireEvent.change(input, { target: { value: "  Jane  " } });
    expect(onChange).toHaveBeenCalledWith("Jane");
  });

  it("shows the checking hint while checkingUsername", () => {
    render(
      <UsernameField
        {...makeProps({ checkingUsername: true, usernameAvailable: null })}
      />
    );

    expect(
      screen.getByText("Checking availability...")
    ).toBeInTheDocument();
  });

  it("shows the available hint when the check succeeds", () => {
    render(
      <UsernameField
        {...makeProps({
          checkingUsername: false,
          usernameAvailable: true,
        })}
      />
    );

    expect(screen.getByText("✓ Username is available")).toBeInTheDocument();
  });

  it("shows the taken hint when the check fails", () => {
    render(
      <UsernameField
        {...makeProps({
          checkingUsername: false,
          usernameAvailable: false,
        })}
      />
    );

    expect(
      screen.getByText("✗ Username already taken")
    ).toBeInTheDocument();
  });

  it("shows no hint at all when usernameAvailable is null and idle", () => {
    const { container } = render(
      <UsernameField
        {...makeProps({ checkingUsername: false, usernameAvailable: null })}
      />
    );

    expect(container.querySelector("p")).toBeNull();
  });
});
