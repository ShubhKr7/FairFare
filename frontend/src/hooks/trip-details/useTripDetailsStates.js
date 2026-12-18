import { useState, useEffect, useRef, useCallback } from "react";
import Cookies from "js-cookie";

/**
 * Custom hook that owns ALL useState and useRef for TripDetails page.
 * The page component receives everything through returned values — zero useState live on it.
 *
 * Structure: useTripDetailsStates() returns an object with:
 *   - useTripMeta: tripDetails, setTripDetails, loading, setLoading, members, setMembers
 *   - useExpenses: expenses, setExpenses, loadingExpenses, setLoadingExpenses, cursorRef, hasMoreRef, isFetchingRef, expensesRequestRef
 *   - useFilterState: selectedMembers, setSelectedMembers, startDate, setStartDate, endDate, setEndDate, selectedMonth, setSelectedMonth, searchQuery, setSearchQuery, debouncedSearch, setDebouncedSearch, debounceTimer
 *   - useModalState: showLeaveConfirmation, setShowLeaveConfirmation, showArchiveConfirmation, setShowArchiveConfirmation, showBannerDeleteConfirm, setShowBannerDeleteConfirm, isArchiving, setIsArchiving, showCrewPopup, setShowCrewPopup, bannerLightbox, setBannerLightbox
 *   - useEditState: isEditing, setIsEditing, editName, setEditName, editDescription, setEditDescription, editFrom, setEditFrom, editTo, setEditTo, saving, setSaving
 *   - useUploadState: isUploadingBanner, setIsUploadingBanner, fileInputRef, filterRef
 *   - useRefs: loaderRef
 */

// --- useTripMeta ---
export const useTripMeta = () => {
  const [tripDetails, setTripDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [members, setMembers] = useState([]);

  return {
    tripDetails,
    setTripDetails,
    loading,
    setLoading,
    members,
    setMembers,
  };
};

// --- useExpenses ---
export const useExpenses = () => {
  const [expenses, setExpenses] = useState([]);
  const [loadingExpenses, setLoadingExpenses] = useState(false);
  const cursorRef = useRef(null);
  const hasMoreRef = useRef(true);
  const isFetchingRef = useRef(false);
  const expensesRequestRef = useRef(0);

  return {
    expenses,
    setExpenses,
    loadingExpenses,
    setLoadingExpenses,
    cursorRef,
    hasMoreRef,
    isFetchingRef,
    expensesRequestRef,
  };
};

// --- useFilterState ---
export const useFilterState = () => {
  const [selectedMembers, setSelectedMembers] = useState([]);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [selectedMonth, setSelectedMonth] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const debounceTimer = useRef(null);

  return {
    selectedMembers,
    setSelectedMembers,
    startDate,
    setStartDate,
    endDate,
    setEndDate,
    selectedMonth,
    setSelectedMonth,
    searchQuery,
    setSearchQuery,
    debouncedSearch,
    setDebouncedSearch,
    debounceTimer,
  };
};

// --- useModalState ---
export const useModalState = () => {
  const [showLeaveConfirmation, setShowLeaveConfirmation] = useState(false);
  const [showArchiveConfirmation, setShowArchiveConfirmation] = useState(false);
  const [showBannerDeleteConfirm, setShowBannerDeleteConfirm] = useState(false);
  const [isArchiving, setIsArchiving] = useState(false);
  const [showCrewPopup, setShowCrewPopup] = useState(false);
  const [bannerLightbox, setBannerLightbox] = useState(false);

  return {
    showLeaveConfirmation,
    setShowLeaveConfirmation,
    showArchiveConfirmation,
    setShowArchiveConfirmation,
    showBannerDeleteConfirm,
    setShowBannerDeleteConfirm,
    isArchiving,
    setIsArchiving,
    showCrewPopup,
    setShowCrewPopup,
    bannerLightbox,
    setBannerLightbox,
  };
};

// --- useEditState ---
export const useEditState = () => {
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editFrom, setEditFrom] = useState("");
  const [editTo, setEditTo] = useState("");
  const [saving, setSaving] = useState(false);

  return {
    isEditing,
    setIsEditing,
    editName,
    setEditName,
    editDescription,
    setEditDescription,
    editFrom,
    setEditFrom,
    editTo,
    setEditTo,
    saving,
    setSaving,
  };
};

// --- useUploadState ---
export const useUploadState = () => {
  const [isUploadingBanner, setIsUploadingBanner] = useState(false);
  const fileInputRef = useRef(null);
  const filterRef = useRef(null);

  return {
    isUploadingBanner,
    setIsUploadingBanner,
    fileInputRef,
    filterRef,
  };
};

// --- useRefs ---
export const useRefs = () => {
  const loaderRef = useRef(null);

  return {
    loaderRef,
  };
};

// --- Combined hook ---
export const useTripDetailsStates = () => {
  const {
    tripDetails,
    setTripDetails,
    loading,
    setLoading,
    members,
    setMembers,
  } = useTripMeta();

  const {
    expenses,
    setExpenses,
    loadingExpenses,
    setLoadingExpenses,
    cursorRef,
    hasMoreRef,
    isFetchingRef,
    expensesRequestRef,
  } = useExpenses();

  const {
    selectedMembers,
    setSelectedMembers,
    startDate,
    setStartDate,
    endDate,
    setEndDate,
    selectedMonth,
    setSelectedMonth,
    searchQuery,
    setSearchQuery,
    debouncedSearch,
    setDebouncedSearch,
    debounceTimer,
  } = useFilterState();

  const {
    showLeaveConfirmation,
    setShowLeaveConfirmation,
    showArchiveConfirmation,
    setShowArchiveConfirmation,
    showBannerDeleteConfirm,
    setShowBannerDeleteConfirm,
    isArchiving,
    setIsArchiving,
    showCrewPopup,
    setShowCrewPopup,
    bannerLightbox,
    setBannerLightbox,
  } = useModalState();

  const {
    isEditing,
    setIsEditing,
    editName,
    setEditName,
    editDescription,
    setEditDescription,
    editFrom,
    setEditFrom,
    editTo,
    setEditTo,
    saving,
    setSaving,
  } = useEditState();

  const {
    isUploadingBanner,
    setIsUploadingBanner,
    fileInputRef,
    filterRef,
  } = useUploadState();

  const { loaderRef } = useRefs();

  return {
    // Trip meta
    useTripMeta: {
      tripDetails,
      setTripDetails,
      loading,
      setLoading,
      members,
      setMembers,
    },
    // Expenses
    useExpenses: {
      expenses,
      setExpenses,
      loadingExpenses,
      setLoadingExpenses,
      cursorRef,
      hasMoreRef,
      isFetchingRef,
      expensesRequestRef,
    },
    // Filters
    useFilterState: {
      selectedMembers,
      setSelectedMembers,
      startDate,
      setStartDate,
      endDate,
      setEndDate,
      selectedMonth,
      setSelectedMonth,
      searchQuery,
      setSearchQuery,
      debouncedSearch,
      setDebouncedSearch,
      debounceTimer,
    },
    // Modals
    useModalState: {
      showLeaveConfirmation,
      setShowLeaveConfirmation,
      showArchiveConfirmation,
      setShowArchiveConfirmation,
      showBannerDeleteConfirm,
      setShowBannerDeleteConfirm,
      isArchiving,
      setIsArchiving,
      showCrewPopup,
      setShowCrewPopup,
      bannerLightbox,
      setBannerLightbox,
    },
    // Edit state
    useEditState: {
      isEditing,
      setIsEditing,
      editName,
      setEditName,
      editDescription,
      setEditDescription,
      editFrom,
      setEditFrom,
      editTo,
      setEditTo,
      saving,
      setSaving,
    },
    // Upload state
    useUploadState: {
      isUploadingBanner,
      setIsUploadingBanner,
      fileInputRef,
      filterRef,
    },
    // Refs
    useRefs: { loaderRef },
  };
};