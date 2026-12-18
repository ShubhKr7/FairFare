// @vitest-environment jsdom

// =============================================================================
// frontend/tests/unit/pages/Profile.test.jsx
// -----------------------------------------------------------------------------
// Tests for the slim Profile page: it must only compose the 7 profile
// components and wire the 8 controllers + useProfileStates. All children are
// stubbed so we can assert on the exact arguments flowing through.
// =============================================================================

import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";

// --- hoisted mocks referenced by factories -------------------------------
const { navigateMock } = vi.hoisted(() => ({ navigateMock: vi.fn() }));

vi.mock("react-router-dom", () => ({
  useNavigate: () => navigateMock,
}));

vi.mock("js-cookie", () => ({
  default: {
    get: vi.fn(() => "cookie_user_456"),
    set: vi.fn(),
    remove: vi.fn(),
  },
}));

// react-hot-toast is imported (default) but unused in the page's JSX
vi.mock("react-hot-toast", () => ({
  default: { success: vi.fn(), error: vi.fn() },
}));

// --- state hook mock: real nested shape as destructured by the page -------
vi.mock("../../../src/hooks/profile/useProfileStates", () => ({
  useProfileStates: vi.fn(),
}));

// --- controller mock: real return shapes as destructured by the page ------
vi.mock("../../../src/controllers/profile", () => ({
  useFetchProfile: vi.fn(),
  useValidateUsername: vi.fn(),
  useUpdateProfile: vi.fn(),
  useSignOut: vi.fn(),
  useShareProfile: vi.fn(),
  useValidation: vi.fn(),
  useProfileEffects: vi.fn(),
  useFormHandlers: vi.fn(),
}));

// --- component stubs: each is a named export the page imports from the
// components/profile barrel; ProfileCard renders its children so the three
// nested sections appear in the tree ----------------------------------------
vi.mock("../../../src/components/profile", () => ({
  BackgroundEffects: () => <div data-testid="background-effects" />,
  HeaderSection: ({ navigate, handleShareProfile }) => (
    <div data-testid="header-section">
      <button data-testid="header-back" onClick={() => navigate(-1)}>
        Back
      </button>
      <button data-testid="header-share" onClick={handleShareProfile}>
        Share
      </button>
    </div>
  ),
  ProfileCard: ({ children }) => <div data-testid="profile-card">{children}</div>,
  AvatarSection: () => <div data-testid="avatar-section" />,
  FormFields: () => <div data-testid="form-fields" />,
  BottomActions: ({ handleSignOutConfirm }) => (
    <div data-testid="bottom-actions">
      <button data-testid="bottom-signout" onClick={handleSignOutConfirm}>
        Sign Out
      </button>
    </div>
  ),
  SignOutConfirmModal: ({ showSignOutConfirm, setShowSignOutConfirm, handleSignOutConfirm }) =>
    showSignOutConfirm ? (
      <div data-testid="signout-modal">
        <button data-testid="modal-cancel" onClick={() => setShowSignOutConfirm(false)}>
          Cancel
        </button>
        <button data-testid="modal-signout" onClick={handleSignOutConfirm}>
          Sign Out
        </button>
      </div>
    ) : null,
}));

import Profile from "../../../src/pages/Profile";
import { useProfileStates } from "../../../src/hooks/profile/useProfileStates";
import {
  useFetchProfile,
  useValidateUsername,
  useUpdateProfile,
  useSignOut,
  useShareProfile,
  useValidation,
  useProfileEffects,
  useFormHandlers,
} from "../../../src/controllers/profile";

// ---------------------------------------------------------------------------

const makeMockState = (overrides = {}) => ({
  useUserId: { userId: "hook_user_9", setUserId: vi.fn() },
  useProfile: {
    profile: { username: "testuser", email: "test@test.com", upiId: "test@ybl", gender: "Male" },
    setProfile: vi.fn(),
    username: "testuser",
    setUsername: vi.fn(),
  },
  useUsernameValidation: {
    isUsernameAvailable: true,
    setIsUsernameAvailable: vi.fn(),
    checkingUsername: false,
    setCheckingUsername: vi.fn(),
    debouncedQuery: "",
    setDebouncedQuery: vi.fn(),
    controllerRef: { current: null },
  },
  useFileUpload: {
    file: null,
    setFile: vi.fn(),
    preview: null,
    setPreview: vi.fn(),
    uploading: false,
    setUploading: vi.fn(),
    selectedAvatarPath: null,
    setSelectedAvatarPath: vi.fn(),
    isHoveringPhoto: false,
    setIsHoveringPhoto: vi.fn(),
  },
  useUpiError: { upiError: "", setUpiError: vi.fn() },
  useSignOutConfirm: { showSignOutConfirm: false, setShowSignOutConfirm: vi.fn() },
  useUser: {
    user: { _id: "user_123", username: "testuser", email: "test@test.com", gender: "Male" },
    setUser: vi.fn(),
  },
  ...overrides,
});

// per-test controller return values, captured so tests can assert on them
let fetchProfileFn;
let handleSubmitFn;
let signOutConfirmFn;
let handleSignOutFn;
let shareProfileFn;
let formSubmitFn;
let formSignOutConfirmFn;
let state;

const setupControllers = () => {
  fetchProfileFn = vi.fn();
  handleSubmitFn = vi.fn().mockResolvedValue({ ok: true });
  signOutConfirmFn = vi.fn().mockResolvedValue({ ok: true });
  handleSignOutFn = vi.fn();
  shareProfileFn = vi.fn();
  formSubmitFn = vi.fn();
  formSignOutConfirmFn = vi.fn();

  useFetchProfile.mockReturnValue({ fetchProfile: fetchProfileFn });
  useUpdateProfile.mockReturnValue({ handleSubmit: handleSubmitFn });
  useSignOut.mockReturnValue({ handleSignOut: handleSignOutFn, handleSignOutConfirm: signOutConfirmFn });
  useShareProfile.mockReturnValue({ handleShareProfile: shareProfileFn });
  useValidation.mockReturnValue({
    handleChange: vi.fn(),
    handleGenderChange: vi.fn(),
    validateUpi: vi.fn(),
    handleFileChange: vi.fn(),
    handleAvatarSelect: vi.fn(),
  });
  useValidateUsername.mockReturnValue(undefined);
  useProfileEffects.mockReturnValue(undefined);
  useFormHandlers.mockReturnValue({ handleFormSubmit: formSubmitFn, handleSignOutConfirm: formSignOutConfirmFn });
};

const setupPage = (stateOverrides = {}) => {
  state = makeMockState(stateOverrides);
  useProfileStates.mockReturnValue(state);
  setupControllers();
  render(<Profile />);
};

// Lets a single test drive the real handleScrollTop that the page passes to
// useProfileEffects, by overriding that controller mock to invoke the handler.
const setupPageInvokingScroll = () => {
  state = makeMockState();
  useProfileStates.mockReturnValue(state);
  setupControllers();
  useProfileEffects.mockImplementation(
    (_username, _fetchProfile, _setDebouncedQuery, scrollFn) => {
      scrollFn();
    }
  );
  render(<Profile />);
};

describe("Profile page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    navigateMock.mockReset();
  });

  describe("composition", () => {
    it("renders all 7 profile components", () => {
      setupPage();

      expect(screen.getByTestId("background-effects")).toBeInTheDocument();
      expect(screen.getByTestId("header-section")).toBeInTheDocument();
      expect(screen.getByTestId("profile-card")).toBeInTheDocument();
      expect(screen.getByTestId("avatar-section")).toBeInTheDocument();
      expect(screen.getByTestId("form-fields")).toBeInTheDocument();
      expect(screen.getByTestId("bottom-actions")).toBeInTheDocument();
      // modal is hidden while showSignOutConfirm is false
      expect(screen.queryByTestId("signout-modal")).not.toBeInTheDocument();
    });

    it("ProfileCard wraps the nested sections", () => {
      setupPage();

      const card = screen.getByTestId("profile-card");
      // ProfileCard renders its children (the nested div with avatar, form, bottom actions)
      expect(card).toContainHTML("avatar-section");
      expect(card).toContainHTML("form-fields");
      expect(card).toContainHTML("bottom-actions");
    });
  });

  describe("controller wiring", () => {
    it("calls useFetchProfile with (hookUserId, setUser, setProfile, setPreview, setUsername)", () => {
      setupPage();

      expect(useFetchProfile).toHaveBeenCalledWith(
        "hook_user_9",
        state.useUser.setUser,
        state.useProfile.setProfile,
        state.useFileUpload.setPreview,
        state.useProfile.setUsername
      );
    });

    it("falls back to the cookie id when the hook user id is absent", () => {
      setupPage({ useUserId: { userId: undefined, setUserId: vi.fn() } });

      expect(useFetchProfile).toHaveBeenCalledWith(
        "cookie_user_456",
        state.useUser.setUser,
        state.useProfile.setProfile,
        state.useFileUpload.setPreview,
        state.useProfile.setUsername
      );
    });

    it("calls useUpdateProfile with all 12 arguments including navigate", () => {
      setupPage();

      expect(useUpdateProfile).toHaveBeenCalledWith(
        "hook_user_9",
        state.useProfile.profile,
        state.useFileUpload.selectedAvatarPath,
        state.useFileUpload.file,
        state.useFileUpload.setUploading,
        state.useUser.setUser,
        state.useProfile.setProfile,
        state.useFileUpload.setPreview,
        state.useProfile.setUsername,
        state.useFileUpload.setSelectedAvatarPath,
        state.useFileUpload.setFile,
        navigateMock
      );
    });

    it("calls useSignOut with (setShowSignOutConfirm, navigate)", () => {
      setupPage();

      expect(useSignOut).toHaveBeenCalledWith(
        state.useSignOutConfirm.setShowSignOutConfirm,
        navigateMock
      );
    });

    it("calls useShareProfile with the user from state", () => {
      setupPage();

      expect(useShareProfile).toHaveBeenCalledWith(state.useUser.user);
    });

    it("calls useValidation with profile + setters + current file/avatar", () => {
      setupPage();

      expect(useValidation).toHaveBeenCalledWith(
        state.useProfile.profile,
        state.useProfile.setProfile,
        state.useProfile.setUsername,
        state.useUpiError.setUpiError,
        state.useFileUpload.setFile,
        state.useFileUpload.setSelectedAvatarPath,
        state.useFileUpload.setPreview,
        state.useFileUpload.file,
        state.useFileUpload.selectedAvatarPath
      );
    });

    it("calls useValidateUsername with the debounce + ref plumbing", () => {
      setupPage();

      expect(useValidateUsername).toHaveBeenCalledWith(
        state.useUsernameValidation.debouncedQuery,
        "hook_user_9",
        state.useUsernameValidation.controllerRef,
        state.useUsernameValidation.setIsUsernameAvailable,
        state.useUsernameValidation.setCheckingUsername
      );
    });

    it("calls useProfileEffects with (username, fetchProfile, setDebouncedQuery, scroll fn)", () => {
      setupPage();

      expect(useProfileEffects).toHaveBeenCalledWith(
        state.useProfile.username,
        fetchProfileFn,
        state.useUsernameValidation.setDebouncedQuery,
        expect.any(Function)
      );
    });

    it("calls useFormHandlers with (handleSubmit, sign-out confirm action)", () => {
      setupPage();

      expect(useFormHandlers).toHaveBeenCalledWith(handleSubmitFn, signOutConfirmFn);
    });
  });

  describe("interactions", () => {
    it("opening the sign-out modal via BottomActions sets state to true", () => {
      setupPage();

      fireEvent.click(screen.getByTestId("bottom-signout"));

      expect(state.useSignOutConfirm.setShowSignOutConfirm).toHaveBeenCalledWith(true);
    });

    it("shows the modal when showSignOutConfirm is true and confirms via the form handler", () => {
      setupPage({
        useSignOutConfirm: {
          showSignOutConfirm: true,
          setShowSignOutConfirm: vi.fn(),
        },
      });

      const modal = screen.getByTestId("signout-modal");
      fireEvent.click(modal.querySelector('[data-testid="modal-signout"]'));
      expect(formSignOutConfirmFn).toHaveBeenCalledTimes(1);

      fireEvent.click(modal.querySelector('[data-testid="modal-cancel"]'));
      expect(state.useSignOutConfirm.setShowSignOutConfirm).toHaveBeenCalledWith(false);
    });

    it("the header share button calls the share controller handler", () => {
      setupPage();

      fireEvent.click(screen.getByTestId("header-share"));
      expect(shareProfileFn).toHaveBeenCalledTimes(1);
    });

    it("the header back button navigates back", () => {
      setupPage();

      fireEvent.click(screen.getByTestId("header-back"));
      expect(navigateMock).toHaveBeenCalledWith(-1);
    });

    it("passes a scroll handler to useProfileEffects that scrolls to top", () => {
      window.scrollTo.mockClear();
      setupPageInvokingScroll();

      expect(window.scrollTo).toHaveBeenCalledWith({
        top: 0,
        left: 0,
        behavior: "smooth",
      });
    });
  });
});
