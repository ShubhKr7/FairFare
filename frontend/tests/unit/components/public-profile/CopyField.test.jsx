import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import CopyField from "../../../../src/components/public-profile/CopyField";
import React from "react";
import { User } from "lucide-react";

describe("CopyField", () => {
  const onCopy = vi.fn();

  it("should render label and value", () => {
    render(
      <CopyField
        label="Username"
        value="testuser"
        icon={<User data-testid="user-icon" />}
        onCopy={onCopy}
      />
    );

    expect(screen.getByText("Username")).toBeInTheDocument();
    expect(screen.getByText("testuser")).toBeInTheDocument();
    expect(screen.getByTestId("user-icon")).toBeInTheDocument();
  });

  it("should call onCopy when clicked", () => {
    render(
      <CopyField
        label="Username"
        value="testuser"
        icon={<User />}
        onCopy={onCopy}
      />
    );

    fireEvent.click(screen.getByRole("button"));
    expect(onCopy).toHaveBeenCalledWith("testuser");
  });

  it("should apply truncate class when truncate prop is true", () => {
    const { container } = render(
      <CopyField
        label="Username"
        value="testuser"
        icon={<User />}
        onCopy={onCopy}
        truncate={true}
      />
    );

    const wrapperDiv = container.querySelector(".overflow-hidden.mr-2");
    expect(wrapperDiv).toBeInTheDocument();
  });
});
