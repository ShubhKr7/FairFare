// @vitest-environment jsdom

// =============================================================================
// frontend/tests/unit/components/profile/AvatarSection.test.jsx
// -----------------------------------------------------------------------------
// Unit tests for the AvatarSection component
// =============================================================================

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import AvatarSection from "../../../../src/components/profile/AvatarSection";

// Mock lucide-react icons used by AvatarSection
vi.mock("lucide-react", () => ({
  Camera: (props) => <svg data-testid="camera-icon" {...props} />,
  Upload: (props) => <svg data-testid="upload-icon" {...props} />,
}));

// Mock AvatarSelector (default export — the real one pulls in image assets)
vi.mock("../../../../src/components/AvatarSelector", () => ({
  default: ({ gender, setGender, onSelectAvatar }) => (
    <div data-testid="avatar-selector">
      <button data-testid="select-gender" onClick={() => setGender("Female")}>
        {gender}
      </button>
      <button
        data-testid="select-avatar"
        onClick={() => onSelectAvatar("avatar-src", "/Avatars/Male/1.jpeg")}
      >
        avatar
      </button>
    </div>
  ),
}));

describe("AvatarSection component", () => {
  const makeProps = (overrides = {}) => ({
    preview: null,
    isHoveringPhoto: false,
    setIsHoveringPhoto: vi.fn(),
    handleFileChange: vi.fn(),
    handleAvatarSelect: vi.fn(),
    profile: { username: "testuser", gender: "" },
    handleGenderChange: vi.fn(),
    uploading: false,
    ...overrides,
  });

  let props;

  const renderComponent = (overrides = {}) => {
    props = makeProps(overrides);
    return render(<AvatarSection {...props} />);
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("Rendering", () => {
    it("shows the camera placeholder when there is no preview", () => {
      renderComponent({ preview: null });

      expect(screen.getByTestId("camera-icon")).toBeInTheDocument();
      expect(screen.queryByAltText("Profile")).not.toBeInTheDocument();
    });

    it("shows the preview image when preview is provided", () => {
      renderComponent({ preview: "https://example.com/me.jpg" });

      const img = screen.getByAltText("Profile");
      expect(img).toHaveAttribute("src", "https://example.com/me.jpg");
    });

    it("shows the 'Change' overlay while hovering the photo", () => {
      renderComponent({ isHoveringPhoto: true });

      expect(screen.getByText("Change")).toBeInTheDocument();
    });

    it("does not show the 'Change' overlay when not hovering", () => {
      renderComponent({ isHoveringPhoto: false });

      expect(screen.queryByText("Change")).not.toBeInTheDocument();
    });

    it("renders the hidden file input wired to handleFileChange", () => {
      const { container } = renderComponent();

      const input = container.querySelector("#photo-upload");
      expect(input).not.toBeNull();
      expect(input).toHaveAttribute("type", "file");
      expect(input).toHaveAttribute("accept", "image/*");
    });

    it("renders the floating upload label pointing at the file input", () => {
      renderComponent();

      const label = screen.getByTestId("upload-icon").closest("label");
      expect(label).not.toBeNull();
      expect(label).toHaveAttribute("for", "photo-upload");
    });
  });

  describe("Interactions", () => {
    it("sets hovering true on mouse enter and false on mouse leave", () => {
      const { container } = renderComponent();

      const avatarBox = container.querySelector(".cursor-pointer");
      fireEvent.mouseEnter(avatarBox);
      expect(props.setIsHoveringPhoto).toHaveBeenCalledWith(true);

      fireEvent.mouseLeave(avatarBox);
      expect(props.setIsHoveringPhoto).toHaveBeenCalledWith(false);
    });

    it("passes file input changes to handleFileChange", () => {
      const { container } = renderComponent();

      const input = container.querySelector("#photo-upload");
      const file = new File(["dummy"], "photo.jpg", { type: "image/jpeg" });
      fireEvent.change(input, { target: { files: [file] } });

      expect(props.handleFileChange).toHaveBeenCalledTimes(1);
      expect(props.handleFileChange.mock.calls[0][0].target.files[0]).toBe(file);
    });

    it("forwards gender changes from AvatarSelector to handleGenderChange", () => {
      renderComponent();

      fireEvent.click(screen.getByTestId("select-gender"));

      expect(props.handleGenderChange).toHaveBeenCalledWith("Female");
    });

    it("passes profile gender to AvatarSelector", () => {
      renderComponent({ profile: { username: "testuser", gender: "Male" } });

      const selector = screen.getByTestId("avatar-selector");
      const genderBtn = screen.getByTestId("select-gender");
      expect(genderBtn).toHaveTextContent("Male");
      expect(selector).toBeInTheDocument();
    });

    it("forwards avatar selection to handleAvatarSelect with src and public path", () => {
      renderComponent();

      fireEvent.click(screen.getByTestId("select-avatar"));

      expect(props.handleAvatarSelect).toHaveBeenCalledWith("avatar-src", "/Avatars/Male/1.jpeg");
    });
  });
});
