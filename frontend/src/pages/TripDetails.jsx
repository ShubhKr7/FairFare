import { useState, useEffect, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Toaster } from "react-hot-toast";
import Cookies from "js-cookie";

import { useTripDetailsStates } from "../hooks/trip-details/useTripDetailsStates";

import {
  useFetchMeta,
  useFormatDateDisplay,
  useLoadExpenses,
  useInfiniteScroll,
  useResetExpenses,
  useExpenseFilter,
  useHandleBannerUpload,
  useHandleBannerDelete,
  useSaveTrip,
  useStartEditing,
  useCancelEditing,
  useNavigation,
  useArchiveToggle,
  useLeaveGroup,
  useHandleDeleteExpense,
  useHandleApplyFilters,
  useHandleClearAllFilters,
  LeaveConfirmationModal,
  ArchiveConfirmationModal,
  BannerDeleteConfirmModal,
  CrewPopup,
} from "../controllers/trip-details";

import {
  BackgroundAtmosphere,
  NavigationBar,
  HeroSection,
  CrewSection,
  MissionLog,
  ExpenseList,
  BannerLightbox,
  TripExpenseFilters,
} from "../components/trip-details";

// Mobile detection hook (replaces @uidotdev/react-hooks useMediaQuery)
const useIsMobile = () => {
  const [isMobile, setIsMobile] = useState(false);
  useEffect(() => {
    const checkIsMobile = () => setIsMobile(window.innerWidth < 640);
    checkIsMobile();
    window.addEventListener("resize", checkIsMobile);
    return () => window.removeEventListener("resize", checkIsMobile);
  }, []);
  return isMobile;
};

const TripDetails = () => {
  const { tripId } = useParams();
  const navigate = useNavigate();

  // Resize detection for mobile
  const isMobile = useIsMobile();

  // --- STATE ---
  const {
    useTripMeta: {
      tripDetails,
      setTripDetails,
      loading,
      setLoading,
      members,
      setMembers,
    },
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
    useUploadState: {
      isUploadingBanner,
      setIsUploadingBanner,
      fileInputRef,
      filterRef,
    },
    useRefs: { loaderRef },
  } = useTripDetailsStates();

  // --- CONTROLLERS ---
  const { fetchMeta } = useFetchMeta(
    tripId,
    setTripDetails,
    setMembers,
    setLoading
  );

  const { formatDateDisplay } = useFormatDateDisplay();

  const { loadExpenses } = useLoadExpenses(
    tripId,
    debouncedSearch,
    selectedMembers,
    startDate,
    endDate,
    selectedMonth,
    hasMoreRef,
    isFetchingRef,
    expensesRequestRef,
    setExpenses,
    setLoadingExpenses
  );

  useInfiniteScroll(loaderRef, hasMoreRef, isFetchingRef, loadExpenses);

  const { filteredExpenses } = useExpenseFilter(expenses, debouncedSearch);

  const { handleBannerUpload } = useHandleBannerUpload(
    tripId,
    setTripDetails,
    setIsUploadingBanner
  );

  const { handleBannerDelete } = useHandleBannerDelete(
    tripId,
    tripDetails,
    setTripDetails,
    setIsUploadingBanner
  );

  const { saveEditing } = useSaveTrip(
    tripId,
    editName,
    editDescription,
    editFrom,
    editTo,
    setSaving,
    setIsEditing,
    setTripDetails
  );

  const { startEditing } = useStartEditing(
    tripDetails,
    setEditName,
    setEditDescription,
    setEditFrom,
    setEditTo,
    setIsEditing
  );

  const { cancelEditing } = useCancelEditing(setIsEditing);

  const {
    handleBackClick,
    handleAddMember,
    handleRemoveMember,
    handleAddExpenseClick,
  } = useNavigation(tripId, members, navigate);

  const { handleToggleArchive } = useArchiveToggle(
    tripId,
    setIsArchiving,
    navigate
  );

  const { handleLeaveGroup } = useLeaveGroup(tripId, members, navigate);

  const { handleDeleteExpense } = useHandleDeleteExpense(
    expenses,
    setExpenses,
    fetchMeta
  );

  const { handleApplyFilters } = useHandleApplyFilters(
    setSelectedMembers,
    setStartDate,
    setEndDate,
    setSelectedMonth,
    setSearchQuery
  );

  const { handleClearAllFilters } = useHandleClearAllFilters(
    setSearchQuery,
    setSelectedMembers,
    setStartDate,
    setEndDate,
    setSelectedMonth
  );

  // --- DEBOUNCE EFFECT ---
  useEffect(() => {
    if (searchQuery === debouncedSearch) return;
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery, debouncedSearch, setDebouncedSearch]);

  // --- DATA FETCHING ---
  const isArchived = tripDetails?.isArchived || false;

  useEffect(() => {
    if (tripId) {
      loadExpenses(true);
    }
  }, [tripId]);

  useEffect(() => {
    if (!debouncedSearch && !selectedMembers.length && !startDate && !endDate && !selectedMonth) {
      loadExpenses(true);
    }
  }, [debouncedSearch, selectedMembers, startDate, endDate, selectedMonth]);

  // --- HAS ACTIVE FILTERS ---
  const hasActiveFilters = Boolean(
    searchQuery?.trim() ||
    startDate ||
    endDate ||
    selectedMonth ||
    selectedMembers.length > 0
  );

  // --- BANNER LIGHTBOX URL ---
  const bannerUrl = tripDetails?.bannerUrl || null;

  // --- PHOTO URL HELPER ---
  const getPhotoUrl = (member) => {
    if (!member) return null;
    if (typeof member === "string") return null;
    return member?.profilePhotoUrl || null;
  };

  // --- PAGE LAYOUT ---
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="min-h-screen bg-zinc-950 text-zinc-100 font-sans relative overflow-hidden pb-20"
    >
      {/* Background Effects */}
      <BackgroundAtmosphere />

      {/* Toaster */}
      <Toaster position="bottom-center" />

      {/* Navigation Bar */}
      <NavigationBar
        handleBackClick={handleBackClick}
        showArchiveConfirmation={showArchiveConfirmation}
        setShowArchiveConfirmation={setShowArchiveConfirmation}
        isArchived={isArchived}
        showLeaveConfirmation={showLeaveConfirmation}
        setShowLeaveConfirmation={setShowLeaveConfirmation}
      />

      {/* Main Content */}
      <div className="px-4 lg:px-6 max-w-4xl mx-auto">
        {/* Hero Section */}
        <HeroSection
          loading={loading}
          bannerUrl={bannerUrl}
          bannerLightbox={bannerLightbox}
          setBannerLightbox={setBannerLightbox}
          onBannerClick={handleBannerUpload}
          onFileInputClick={() => fileInputRef.current?.click()}
          isUploadingBanner={isUploadingBanner}
          fileInputRef={fileInputRef}
          onRemoveBanner={handleBannerDelete}
          tripDetails={tripDetails}
          isEditing={isEditing}
          editName={editName}
          setEditName={setEditName}
          editDescription={editDescription}
          setEditDescription={setEditDescription}
          editFrom={editFrom}
          setEditFrom={setEditFrom}
          editTo={editTo}
          setEditTo={setEditTo}
          saving={saving}
          onSave={saveEditing}
          onCancel={cancelEditing}
          onEdit={startEditing}
          formatDateDisplay={formatDateDisplay}
          navigate={navigate}
        />

        {/* Banner Lightbox */}
        <BannerLightbox
          bannerLightbox={bannerLightbox}
          setBannerLightbox={setBannerLightbox}
          bannerUrl={bannerUrl}
        />

        {/* Mission Log Header */}
        <MissionLog
          onAddExpenseClick={() => {
            if (members.length > 1) {
              navigate("/add-expense", {
                state: { members, propGroupId: tripId },
              });
            }
          }}
          hasActiveFilters={hasActiveFilters}
        />

        {/* Crew Section and Expense List */}
        <div className="grid lg:grid-cols-12 gap-6">
          <CrewSection
            members={members}
            showCrewPopup={showCrewPopup}
            setShowCrewPopup={setShowCrewPopup}
            filterRef={filterRef}
          />

          {/* Expense List */}
          <ExpenseList
            loadingExpenses={loadingExpenses}
            hasActiveFilters={hasActiveFilters}
            filteredExpenses={filteredExpenses}
            expenses={expenses}
            searchQuery={searchQuery}
            startDate={startDate}
            endDate={endDate}
            selectedMonth={selectedMonth}
            selectedMembers={selectedMembers}
            onClearFilters={handleClearAllFilters}
            onDeleteExpense={handleDeleteExpense}
          />
        </div>

        {/* Loader for infinite scroll */}
        <div ref={loaderRef} className="h-1" />
      </div>

      {/* Expense Filters Modal */}
      <TripExpenseFilters
        ref={filterRef}
        searchQuery={searchQuery}
        startDate={startDate}
        endDate={endDate}
        selectedMonth={selectedMonth}
        onApply={handleApplyFilters}
        onClearAll={handleClearAllFilters}
      />

      {/* Modals */}
      <LeaveConfirmationModal
        showLeaveConfirmation={showLeaveConfirmation}
        setShowLeaveConfirmation={setShowLeaveConfirmation}
        handleLeaveGroup={handleLeaveGroup}
      />

      <ArchiveConfirmationModal
        showArchiveConfirmation={showArchiveConfirmation}
        setShowArchiveConfirmation={setShowArchiveConfirmation}
        isArchived={isArchived}
        isArchiving={isArchiving}
        handleToggleArchive={handleToggleArchive}
        setTripDetails={setTripDetails}
      />

      <BannerDeleteConfirmModal
        showBannerDeleteConfirm={showBannerDeleteConfirm}
        setShowBannerDeleteConfirm={setShowBannerDeleteConfirm}
        isUploadingBanner={isUploadingBanner}
        handleBannerDelete={handleBannerDelete}
      />

      <CrewPopup
        showCrewPopup={showCrewPopup}
        setShowCrewPopup={setShowCrewPopup}
        members={members}
        handleAddMember={handleAddMember}
        handleRemoveMember={handleRemoveMember}
        currentUser={tripDetails ? { ...tripDetails, _id: Cookies.get("id") } : null}
      />
    </motion.div>
  );
};

export default TripDetails;