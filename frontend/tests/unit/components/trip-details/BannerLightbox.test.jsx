// @vitest-environment jsdom

// =============================================================================
// Unit tests for BannerLightbox component
// =============================================================================

import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { BannerLightbox } from "../../../../src/components/trip-details";

// Mock framer-motion
vi.mock("framer-motion", () => ({
  motion: {
    div: ({ children, ...props }) => <div {...props}>{children}</div>,
    button: ({ children, ...props }) => <button {...props}>{children}</button>,
    img: (props) => <img {...props} />,
  },
  AnimatePresence: ({ children }) => <>{children}</>,
}));

// Mock lucide-react
vi.mock("lucide-react", () => ({
  X: () => <svg data-testid="x-icon" width="24" height="24" />,
}));

describe("BannerLightbox", () => {
  const defaultProps = {
    bannerLightbox: true,
    setBannerLightbox: vi.fn(),
    bannerUrl: "https://example.com/banner.jpg",
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should return null when bannerLightbox is false", () => {
    const { container } = render(
      <BannerLightbox {...defaultProps} bannerLightbox={false} />
    );

    expect(container.firstChild).toBeNull();
  });

  it("should return null when bannerUrl is missing", () => {
    const { container } = render(
      <BannerLightbox {...defaultProps} bannerUrl={null} />
    );

    expect(container.firstChild).toBeNull();
  });

  it("should render the lightbox with banner image when open", () => {
    render(<BannerLightbox {...defaultProps} />);

    const img = screen.getByRole("img", { name: "Trip Banner" });
    expect(img).toBeInTheDocument();
    expect(img).toHaveAttribute("src", "https://example.com/banner.jpg");
  });

  it("should render close button with X icon", () => {
    render(<BannerLightbox {...defaultProps} />);

    const closeButton = screen.getByRole("button");
    expect(closeButton).toBeInTheDocument();
    expect(screen.getByTestId("x-icon")).toBeInTheDocument();
  });

  it("should close lightbox when clicking backdrop", () => {
    const mockSetBannerLightbox = vi.fn();
    render(
      <BannerLightbox
        {...defaultProps}
        setBannerLightbox={mockSetBannerLightbox}
      />
    );

    const overlay = screen.getByRole("img").closest(".fixed");
    fireEvent.click(overlay);

    expect(mockSetBannerLightbox).toHaveBeenCalledWith(false);
  });

  it("should close lightbox when clicking X button", () => {
    const mockSetBannerLightbox = vi.fn();
    render(
      <BannerLightbox
        {...defaultProps}
        setBannerLightbox={mockSetBannerLightbox}
      />
    );

    const closeButton = screen.getByRole("button");
    if (closeButton.querySelector('[data-testid="x-icon"]')) {
      fireEvent.click(closeButton);
    }

    expect(mockSetBannerLightbox).toHaveBeenCalledWith(false);
  });

  it("should not close when clicking the image (stopPropagation)", () => {
    const mockSetBannerLightbox = vi.fn();
    render(
      <BannerLightbox
        {...defaultProps}
        setBannerLightbox={mockSetBannerLightbox}
      />
    );

    const img = screen.getByRole("img", { name: "Trip Banner" });
    fireEvent.click(img);

    // Clicking the image must not propagate to the overlay close handler
    expect(mockSetBannerLightbox).not.toHaveBeenCalled();
  });

  it("should render image with correct styling classes", () => {
    const { container } = render(<BannerLightbox {...defaultProps} />);

    const img = screen.getByRole("img", { name: "Trip Banner" });
    expect(img).toHaveClass("max-w-[95vw]");
    expect(img).toHaveClass("max-h-[90vh]");
    expect(img).toHaveClass("object-contain");
  });

  it("should render overlay with backdrop blur styling", () => {
    const { container } = render(<BannerLightbox {...defaultProps} />);

    const overlay = container.querySelector(".fixed");
    expect(overlay).toHaveClass("bg-black/90");
    expect(overlay).toHaveClass("backdrop-blur-sm");
  });
});