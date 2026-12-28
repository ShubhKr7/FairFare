import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import PhotoLightbox from "../../../../src/components/public-profile/PhotoLightbox";
import React from "react";

describe("PhotoLightbox", () => {
  const onClose = vi.fn();

  it("should not render when showPhoto is false", () => {
    const { container } = render(
      <PhotoLightbox showPhoto={false} profilePhotoUrl="test-url" onClose={onClose} />
    );
    expect(container.firstChild).toBeNull();
  });

  it("should render when showPhoto is true and handle click", () => {
    render(
      <PhotoLightbox showPhoto={true} profilePhotoUrl="test-url" onClose={onClose} />
    );

    const img = screen.getByAltText("Enlarged Profile");
    expect(img).toBeInTheDocument();
    expect(img).toHaveAttribute("src", "test-url");

    fireEvent.click(screen.getByRole("img").parentElement);
    expect(onClose).toHaveBeenCalled();
  });

  it("should use default icon if profilePhotoUrl is missing", () => {
    render(
      <PhotoLightbox showPhoto={true} profilePhotoUrl={null} onClose={onClose} />
    );
    const img = screen.getByAltText("Enlarged Profile");
    expect(img.getAttribute("src")).toBe("/userIcon.png");
  });
});
