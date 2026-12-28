import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import ProfilePhoto from "../../../../src/components/public-profile/ProfilePhoto";
import React from "react";

describe("ProfilePhoto", () => {
  const onPhotoClick = vi.fn();

  it("should render and handle click", () => {
    render(<ProfilePhoto profilePhotoUrl="test-url" onPhotoClick={onPhotoClick} />);
    const img = screen.getByAltText("Profile");
    expect(img).toHaveAttribute("src", "test-url");
    fireEvent.click(img);
    expect(onPhotoClick).toHaveBeenCalled();
  });

  it("should use default icon if url missing", () => {
    render(<ProfilePhoto profilePhotoUrl={null} onPhotoClick={onPhotoClick} />);
    const img = screen.getByAltText("Profile");
    expect(img.getAttribute("src")).toBe("/userIcon.png");
  });
});
