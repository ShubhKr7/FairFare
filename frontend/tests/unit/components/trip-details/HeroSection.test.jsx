// @vitest-environment jsdom

// =============================================================================
// Unit tests for HeroSection component
// =============================================================================

import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import HeroSection from "../../../../src/components/trip-details/HeroSection.jsx";

// Mock framer-motion
vi.mock("framer-motion", () => ({
  motion: {
    div: ({ children, ...props }) => <div {...props}>{children}</div>,
  },
}));

// Mock lucide-react icons
vi.mock("lucide-react", () => ({
  Pencil: () => <svg data-testid="pencil-icon" />,
  Check: () => <svg data-testid="check-icon" />,
  X: () => <svg data-testid="x-icon" />,
  CalendarDays: () => <svg data-testid="calendar-days-icon" />,
}));

// Mock react-icons
vi.mock("react-icons/fa", () => ({
  FaChartBar: () => <svg data-testid="chart-bar-icon" />,
}));

// Mock DatePicker
vi.mock("../../../../src/components/DatePicker", () => ({
  default: ({ label, onChange }) => (
    <button data-testid={`datepicker-${label}`} onClick={() => onChange(`${label}-value`)}>
      {label}
    </button>
  ),
}));

// Mock date utils
vi.mock("../../../../src/utils/dateUtils", () => ({
  formatDateForPicker: (d) => String(d),
}));

const defaultProps = {
  loading: false,
  bannerUrl: null,
  bannerLightbox: false,
  setBannerLightbox: vi.fn(),
  onBannerClick: vi.fn(),
  onFileInputClick: vi.fn(),
  isUploadingBanner: false,
  fileInputRef: { current: { click: vi.fn() } },
  onRemoveBanner: vi.fn(),
  tripDetails: {
    _id: "grp_abc123",
    name: "Kyoto Getaway",
    description: "Temples and food",
    from: "2024-04-01",
    to: "2024-04-08",
  },
  isEditing: false,
  editName: "Kyoto Getaway",
  setEditName: vi.fn(),
  editDescription: "Temples and food",
  setEditDescription: vi.fn(),
  editFrom: "2024-04-01",
  setEditFrom: vi.fn(),
  editTo: "2024-04-08",
  setEditTo: vi.fn(),
  saving: false,
  onSave: vi.fn(),
  onCancel: vi.fn(),
  onEdit: vi.fn(),
  formatDateDisplay: (d) => String(d),
  navigate: vi.fn(),
};

describe("HeroSection", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("banner area", () => {
    it("renders the banner image and opens the lightbox on click", () => {
      const mockSetBannerLightbox = vi.fn();
      render(
        <HeroSection {...defaultProps} bannerUrl="/banners/kyoto.jpg" setBannerLightbox={mockSetBannerLightbox} />
      );

      const img = screen.getByRole("img", { name: "Trip Banner" });
      expect(img).toHaveAttribute("src", "/banners/kyoto.jpg");
      fireEvent.click(img);
      expect(mockSetBannerLightbox).toHaveBeenCalledWith(true);
    });

    it("shows the gradient placeholder when no banner is set", () => {
      render(<HeroSection {...defaultProps} bannerUrl={null} />);

      expect(screen.queryByRole("img", { name: "Trip Banner" })).not.toBeInTheDocument();
      expect(screen.getByText("Add Cover")).toBeInTheDocument();
    });

    it("uses default gradient when trip name is empty string for gradient generation", () => {
      // When banner is null, generateGradient is called with tripDetails?.name
      const { container } = render(<HeroSection {...defaultProps} bannerUrl={null} tripDetails={{ _id: "grp_abc123", name: "" }} />);
      // The gradient style should be applied to the background div
      const bgDiv = container.querySelector('[style*="linear-gradient"]');
      expect(bgDiv).toBeInTheDocument();
    });

    it("shows Change Cover plus Remove buttons when a banner exists", () => {
      const mockOnRemoveBanner = vi.fn();
      render(<HeroSection {...defaultProps} bannerUrl="/banners/kyoto.jpg" onRemoveBanner={mockOnRemoveBanner} />);

      expect(screen.getByText("Change Cover")).toBeInTheDocument();
      fireEvent.click(screen.getByText("Remove"));
      expect(mockOnRemoveBanner).toHaveBeenCalled();
    });

    it("shows a spinner and disables the cover buttons while uploading", () => {
      render(<HeroSection {...defaultProps} bannerUrl="/banners/kyoto.jpg" isUploadingBanner={true} />);

      expect(document.querySelector(".animate-spin")).toBeInTheDocument();
      expect(screen.getByText("Change Cover")).toBeDisabled();
      expect(screen.getByText("Remove")).toBeDisabled();
    });

    it("clicking Change Cover opens the hidden file input", () => {
      const { container } = render(<HeroSection {...defaultProps} />);

      const fileInput = container.querySelector('input[type="file"]');
      const clickSpy = vi.spyOn(fileInput, "click");
      fireEvent.click(screen.getByText("Add Cover"));
      expect(clickSpy).toHaveBeenCalled();
    });

    it("passes file input changes to onBannerClick", () => {
      const mockOnBannerClick = vi.fn();
      const fakeFiles = [{ name: "cover.png" }];
      render(<HeroSection {...defaultProps} onBannerClick={mockOnBannerClick} />);

      const fileInput = document.querySelector('input[type="file"]');
      expect(fileInput).toBeInTheDocument();
      fireEvent.change(fileInput, { target: { files: fakeFiles } });
      expect(mockOnBannerClick).toHaveBeenCalledTimes(1);
    });
  });

  describe("loading state", () => {
    it("renders the loading skeleton while trip details load", () => {
      const { container } = render(<HeroSection {...defaultProps} loading={true} />);

      expect(container.querySelector(".animate-pulse")).toBeInTheDocument();
      expect(screen.queryByText("Kyoto Getaway")).not.toBeInTheDocument();
    });
  });

  describe("display mode", () => {
    it("shows the trip id badge derived from _id", () => {
      render(<HeroSection {...defaultProps} />);
      // "grp_abc123".slice(-4).toUpperCase() === "C123"
      const badge = screen.getByText(/Trip #/).closest("span");
      expect(badge.textContent).toBe("Trip #C123");
    });

    it("shows the trip name and description", () => {
      render(<HeroSection {...defaultProps} />);

      expect(screen.getByText("Kyoto Getaway")).toBeInTheDocument();
      expect(screen.getByText("Temples and food")).toBeInTheDocument();
    });

    it("falls back to a placeholder when no description is set", () => {
      render(<HeroSection {...defaultProps} tripDetails={{ _id: "grp_abc123", name: "No Desc" }} />);

      expect(screen.getByText("No description provided.")).toBeInTheDocument();
    });

    it("shows the formatted date range with arrows", () => {
      render(<HeroSection {...defaultProps} />);

      expect(screen.getByText("2024-04-01")).toBeInTheDocument();
      expect(screen.getByText("→")).toBeInTheDocument();
      expect(screen.getByText("2024-04-08")).toBeInTheDocument();
    });

    it("shows 'No dates set' when the trip has no dates", () => {
      render(
        <HeroSection
          {...defaultProps}
          tripDetails={{ _id: "grp_abc123", name: "No Dates" }}
        />
      );

      expect(screen.getByText("No dates set")).toBeInTheDocument();
    });

    it("shows date fallbacks when formatDateDisplay returns null for one date", () => {
      const mockNavigate = vi.fn();
      // Mock that returns null for 'from' date to trigger fallback
      const mockFormatDateDisplay = vi.fn((d) => {
        if (d === "2024-01-01") return null; // from returns null
        if (d === "2024-01-05") return "Jan 5, 2024"; // to returns formatted date
        return null;
      });
      render(
        <HeroSection
          {...defaultProps}
          tripDetails={{ _id: "grp_abc123", name: "Partial Dates", from: "2024-01-01", to: "2024-01-05" }}
          navigate={mockNavigate}
          formatDateDisplay={mockFormatDateDisplay}
        />
      );

      expect(screen.getByText("No start date")).toBeInTheDocument();
      expect(screen.getByText("→")).toBeInTheDocument();
      expect(screen.getByText("Jan 5, 2024")).toBeInTheDocument();
    });

    it("shows both date fallbacks when formatDateDisplay returns null", () => {
      const mockNavigate = vi.fn();
      // Mock that returns null for both dates to trigger both fallbacks
      const mockFormatDateDisplay = vi.fn(() => null);
      render(
        <HeroSection
          {...defaultProps}
          tripDetails={{ _id: "grp_abc123", name: "Partial Dates", from: "2024-01-01", to: "2024-01-05" }}
          navigate={mockNavigate}
          formatDateDisplay={mockFormatDateDisplay}
        />
      );

      expect(screen.getByText("No start date")).toBeInTheDocument();
      expect(screen.getByText("→")).toBeInTheDocument();
      expect(screen.getByText("No end date")).toBeInTheDocument();
    });

    it("calls onEdit when clicking the pencil button", () => {
      const mockOnEdit = vi.fn();
      render(<HeroSection {...defaultProps} onEdit={mockOnEdit} />);

      fireEvent.click(screen.getByTestId("pencil-icon"));
      expect(mockOnEdit).toHaveBeenCalled();
    });

    it("navigates to analytics with the group in state", () => {
      const mockNavigate = vi.fn();
      render(<HeroSection {...defaultProps} navigate={mockNavigate} />);

      fireEvent.click(screen.getByText("Analytics"));
      expect(mockNavigate).toHaveBeenCalledWith("/analytics", {
        state: { group: defaultProps.tripDetails },
      });
    });
  });

  describe("edit mode", () => {
    const editingProps = { isEditing: true, saving: false };

    it("renders the name and description inputs", () => {
      render(<HeroSection {...defaultProps} {...editingProps} />);

      expect(screen.getByPlaceholderText("Trip name")).toHaveValue("Kyoto Getaway");
      expect(screen.getByPlaceholderText("Description (optional)")).toHaveValue("Temples and food");
    });

    it("updates edit state through the inputs", () => {
      const mockSetEditName = vi.fn();
      const mockSetEditDescription = vi.fn();
      render(
        <HeroSection
          {...defaultProps}
          {...editingProps}
          setEditName={mockSetEditName}
          setEditDescription={mockSetEditDescription}
        />
      );

      const nameInput = screen.getByPlaceholderText("Trip name");
      const descInput = screen.getByPlaceholderText("Description (optional)");
      fireEvent.change(nameInput, { target: { value: "New Trip" } });
      fireEvent.change(descInput, { target: { value: "New description" } });
      expect(mockSetEditName).toHaveBeenCalledWith("New Trip");
      expect(mockSetEditDescription).toHaveBeenCalledWith("New description");
    });

    it("renders From and To date pickers wired to edit state", () => {
      const mockSetEditFrom = vi.fn();
      const mockSetEditTo = vi.fn();
      render(
        <HeroSection
          {...defaultProps}
          {...editingProps}
          setEditFrom={mockSetEditFrom}
          setEditTo={mockSetEditTo}
        />
      );

      expect(screen.getByTestId("datepicker-From")).toBeInTheDocument();
      expect(screen.getByTestId("datepicker-To")).toBeInTheDocument();
      // Trigger onChange handlers to cover the callback statements
      fireEvent.click(screen.getByTestId("datepicker-From"));
      expect(mockSetEditFrom).toHaveBeenCalled();
      fireEvent.click(screen.getByTestId("datepicker-To"));
      expect(mockSetEditTo).toHaveBeenCalled();
    });

    it("calls onSave when clicking Save", () => {
      const mockOnSave = vi.fn();
      render(<HeroSection {...defaultProps} {...editingProps} onSave={mockOnSave} />);

      fireEvent.click(screen.getByText("Save"));
      expect(mockOnSave).toHaveBeenCalled();
    });

    it("shows Saving... and disables Save while saving", () => {
      render(<HeroSection {...defaultProps} isEditing={true} saving={true} />);

      expect(screen.getByText("Saving...")).toBeInTheDocument();
      expect(screen.getByText("Saving...").closest("button")).toBeDisabled();
    });

    it("calls onCancel when clicking Cancel", () => {
      const mockOnCancel = vi.fn();
      render(<HeroSection {...defaultProps} {...editingProps} onCancel={mockOnCancel} />);

      fireEvent.click(screen.getByText("Cancel"));
      expect(mockOnCancel).toHaveBeenCalled();
    });
  });
});
