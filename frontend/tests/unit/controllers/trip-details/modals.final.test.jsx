// @vitest-environment jsdom

// =============================================================================
// frontend/tests/unit/controllers/trip-details/modals.test.jsx
// -----------------------------------------------------------------------------
// Unit tests for modal components (LeaveConfirmationModal, ArchiveConfirmationModal, BannerDeleteConfirmModal)
// =============================================================================

import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import React from "react";
import {
  LeaveConfirmationModal,
  ArchiveConfirmationModal,
  BannerDeleteConfirmModal,
  useBannerLightboxActions,
} from "../../../../src/controllers/trip-details/modals.jsx";

describe("LeaveConfirmationModal component", () => {
  const mockHandleLeaveGroup = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders null when showLeaveConfirmation is false", () => {
    const { container } = render(
      <LeaveConfirmationModal
        showLeaveConfirmation={false}
        setShowLeaveConfirmation={vi.fn()}
        handleLeaveGroup={mockHandleLeaveGroup}
      />
    );

    expect(container.firstChild).toBeNull();
  });

  it("renders modal when showLeaveConfirmation is true", () => {
    render(
      <LeaveConfirmationModal
        showLeaveConfirmation={true}
        setShowLeaveConfirmation={vi.fn()}
        handleLeaveGroup={mockHandleLeaveGroup}
      />
    );

    expect(screen.getByText("Abort Mission?")).toBeInTheDocument();
    expect(screen.getByText("Stay")).toBeInTheDocument();
    expect(screen.getByText("Leave Group")).toBeInTheDocument();
  });

  it("calls setShowLeaveConfirmation when Cancel is clicked", () => {
    const mockSetShowLeaveConfirmation = vi.fn();

    render(
      <LeaveConfirmationModal
        showLeaveConfirmation={true}
        setShowLeaveConfirmation={mockSetShowLeaveConfirmation}
        handleLeaveGroup={mockHandleLeaveGroup}
      />
    );

    fireEvent.click(screen.getByText("Stay"));

    expect(mockSetShowLeaveConfirmation).toHaveBeenCalledWith(false);
    expect(mockHandleLeaveGroup).not.toHaveBeenCalled();
  });

  it("calls handleLeaveGroup when Leave Group is clicked", () => {
    const mockSetShowLeaveConfirmation = vi.fn();

    render(
      <LeaveConfirmationModal
        showLeaveConfirmation={true}
        setShowLeaveConfirmation={mockSetShowLeaveConfirmation}
        handleLeaveGroup={mockHandleLeaveGroup}
      />
    );

    fireEvent.click(screen.getByText("Leave Group"));

    expect(mockSetShowLeaveConfirmation).toHaveBeenCalledWith(false);
    expect(mockHandleLeaveGroup).toHaveBeenCalled();
  });
});

describe("ArchiveConfirmationModal component", () => {
  const mockHandleToggleArchive = vi.fn();
  const mockSetTripDetails = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders null when showArchiveConfirmation is false", () => {
    const { container } = render(
      <ArchiveConfirmationModal
        showArchiveConfirmation={false}
        setShowArchiveConfirmation={vi.fn()}
        isArchived={false}
        isArchiving={false}
        handleToggleArchive={mockHandleToggleArchive}
        setTripDetails={mockSetTripDetails}
      />
    );

    expect(container.firstChild).toBeNull();
  });

  it("renders archive modal with correct styling for non-archived trip", () => {
    render(
      <ArchiveConfirmationModal
        showArchiveConfirmation={true}
        setShowArchiveConfirmation={vi.fn()}
        isArchived={false}
        isArchiving={false}
        handleToggleArchive={mockHandleToggleArchive}
        setTripDetails={mockSetTripDetails}
      />
    );

    expect(screen.getByText("Archive this group?")).toBeInTheDocument();
    expect(screen.getByText("Archive")).toBeInTheDocument();
    // Use queryByText to verify "Unarchive" is not present
    expect(screen.queryByText("Unarchive")).not.toBeInTheDocument();
  });

  it("renders unarchive modal with correct styling for archived trip", () => {
    render(
      <ArchiveConfirmationModal
        showArchiveConfirmation={true}
        setShowArchiveConfirmation={vi.fn()}
        isArchived={true}
        isArchiving={false}
        handleToggleArchive={mockHandleToggleArchive}
        setTripDetails={mockSetTripDetails}
      />
    );

    expect(screen.getByText("Unarchive this group?")).toBeInTheDocument();
    expect(screen.getByText("Unarchive")).toBeInTheDocument();
    // Use queryByText to verify "Archive" is not present (getByText does substring matching)
    expect(screen.queryByText("Archive")).not.toBeInTheDocument();
  });

  it("calls handleToggleArchive with isArchived when archive button is clicked", () => {
    const mockSetShowArchiveConfirmation = vi.fn();

    render(
      <ArchiveConfirmationModal
        showArchiveConfirmation={true}
        setShowArchiveConfirmation={mockSetShowArchiveConfirmation}
        isArchived={false}
        isArchiving={false}
        handleToggleArchive={mockHandleToggleArchive}
        setTripDetails={mockSetTripDetails}
      />
    );

    fireEvent.click(screen.getByText("Archive"));

    expect(mockHandleToggleArchive).toHaveBeenCalledWith(false, mockSetTripDetails);
  });

  it("calls handleToggleArchive with isArchived=true when unarchive button is clicked", () => {
    const mockSetShowArchiveConfirmation = vi.fn();

    render(
      <ArchiveConfirmationModal
        showArchiveConfirmation={true}
        setShowArchiveConfirmation={mockSetShowArchiveConfirmation}
        isArchived={true}
        isArchiving={false}
        handleToggleArchive={mockHandleToggleArchive}
        setTripDetails={mockSetTripDetails}
      />
    );

    fireEvent.click(screen.getByText("Unarchive"));

    expect(mockHandleToggleArchive).toHaveBeenCalledWith(true, mockSetTripDetails);
  });

  it("disables Cancel button when isArchiving is true", () => {
    render(
      <ArchiveConfirmationModal
        showArchiveConfirmation={true}
        setShowArchiveConfirmation={vi.fn()}
        isArchived={false}
        isArchiving={true}
        handleToggleArchive={mockHandleToggleArchive}
        setTripDetails={mockSetTripDetails}
      />
    );

    const cancelButton = screen.getByText("Cancel");
    expect(cancelButton).toBeDisabled();
  });

  it("shows 'Please wait...' when isArchiving is true", () => {
    render(
      <ArchiveConfirmationModal
        showArchiveConfirmation={true}
        setShowArchiveConfirmation={vi.fn()}
        isArchived={false}
        isArchiving={true}
        handleToggleArchive={mockHandleToggleArchive}
        setTripDetails={mockSetTripDetails}
      />
    );

    expect(screen.getByText("Please wait...")).toBeInTheDocument();
    // When isArchiving is true, the Archive button shows "Please wait..."
    // and the Unarchive button is not rendered; the h3 still shows "Archive this group?"
    expect(screen.getByText("Please wait...")).toBeInTheDocument();
  });

  it("closes the modal when Cancel is clicked and not archiving", () => {
    const mockSetShowArchiveConfirmation = vi.fn();

    render(
      <ArchiveConfirmationModal
        showArchiveConfirmation={true}
        setShowArchiveConfirmation={mockSetShowArchiveConfirmation}
        isArchived={false}
        isArchiving={false}
        handleToggleArchive={mockHandleToggleArchive}
        setTripDetails={mockSetTripDetails}
      />
    );

    fireEvent.click(screen.getByText("Cancel"));

    expect(mockSetShowArchiveConfirmation).toHaveBeenCalledWith(false);
    expect(mockHandleToggleArchive).not.toHaveBeenCalled();
  });
});

describe("BannerDeleteConfirmModal component", () => {
  const mockHandleBannerDelete = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders null when showBannerDeleteConfirm is false", () => {
    const { container } = render(
      <BannerDeleteConfirmModal
        showBannerDeleteConfirm={false}
        setShowBannerDeleteConfirm={vi.fn()}
        isUploadingBanner={false}
        handleBannerDelete={mockHandleBannerDelete}
      />
    );

    expect(container.firstChild).toBeNull();
  });

  it("renders modal when showBannerDeleteConfirm is true", () => {
    render(
      <BannerDeleteConfirmModal
        showBannerDeleteConfirm={true}
        setShowBannerDeleteConfirm={vi.fn()}
        isUploadingBanner={false}
        handleBannerDelete={mockHandleBannerDelete}
      />
    );

    expect(screen.getByText("Remove cover image?")).toBeInTheDocument();
    expect(screen.getByText("Cancel")).toBeInTheDocument();
    expect(screen.getByText("Delete")).toBeInTheDocument();
  });

  it("calls setShowBannerDeleteConfirm when Cancel is clicked", () => {
    const mockSetShowBannerDeleteConfirm = vi.fn();

    render(
      <BannerDeleteConfirmModal
        showBannerDeleteConfirm={true}
        setShowBannerDeleteConfirm={mockSetShowBannerDeleteConfirm}
        isUploadingBanner={false}
        handleBannerDelete={mockHandleBannerDelete}
      />
    );

    fireEvent.click(screen.getByText("Cancel"));

    expect(mockSetShowBannerDeleteConfirm).toHaveBeenCalledWith(false);
    expect(mockHandleBannerDelete).not.toHaveBeenCalled();
  });

  it("calls handleBannerDelete when Delete is clicked", () => {
    const mockSetShowBannerDeleteConfirm = vi.fn();

    render(
      <BannerDeleteConfirmModal
        showBannerDeleteConfirm={true}
        setShowBannerDeleteConfirm={mockSetShowBannerDeleteConfirm}
        isUploadingBanner={false}
        handleBannerDelete={mockHandleBannerDelete}
      />
    );

    fireEvent.click(screen.getByText("Delete"));

    expect(mockSetShowBannerDeleteConfirm).toHaveBeenCalledWith(false);
    expect(mockHandleBannerDelete).toHaveBeenCalled();
  });

  it("disables buttons when isUploadingBanner is true", () => {
    render(
      <BannerDeleteConfirmModal
        showBannerDeleteConfirm={true}
        setShowBannerDeleteConfirm={vi.fn()}
        isUploadingBanner={true}
        handleBannerDelete={mockHandleBannerDelete}
      />
    );

    const cancelButton = screen.getByText("Cancel");
    const deleteButton = screen.getByText("Deleting...");

    expect(cancelButton).toBeDisabled();
    expect(deleteButton).toBeDisabled();
    expect(deleteButton).toHaveTextContent("Deleting...");
  });
});

describe("useBannerLightboxActions", () => {
  it("returns an empty handlers object", () => {
    expect(useBannerLightboxActions()).toEqual({});
  });
});