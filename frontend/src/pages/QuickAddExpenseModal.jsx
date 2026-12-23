import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { useQuickAddExpenseStates } from "../hooks/quick-add-expense-modal/useQuickAddExpenseStates";
import {
    useFetchQuickAddData,
    usePrefillEffect,
    useMagicAdd,
    useAutoStartVoice,
    useVoice,
    useSubmitExpense,
    useGroupSelect,
    useHandleClose,
} from "../controllers/quick-add-expense-modal";
import {
    SuccessOverlay,
    ModalHeader,
    MagicBox,
    SplitDetails,
    ManualForm,
    ModeSwitcher,
    SelectionView,
} from "../components/quick-add-expense-modal";

/**
 * Slim rendering file for the quick add expense modal.
 * All state lives in the states hook, all handlers in the controllers,
 * all UI in the extracted components — this file only wires and renders.
 */
const QuickAddExpenseModal = ({ isOpen, onClose, user, autoStartVoice, initialMode, prefill }) => {
    const navigate = useNavigate();

    // All shared state
    const {
        mode, setMode,
        description, setDescription,
        amount, setAmount,
        loading, setLoading,
        trips, setTrips,
        searchQuery, setSearchQuery,
        tripsLoading, setTripsLoading,
        friends, setFriends,
        selectedFriends, setSelectedFriends,
        splitMode, setSplitMode,
        customAmounts, setCustomAmounts,
        paidBy, setPaidBy,
        friendsLoading, setFriendsLoading,
        isFriendsFormOpen, setIsFriendsFormOpen,
        includeMe, setIncludeMe,
        magicPrompt, setMagicPrompt,
        isMagicLoading, setIsMagicLoading,
        isListening, setIsListening,
        showManual, setShowManual,
        highlightFields, setHighlightFields,
        recognitionRef,
        successOverlay, setSuccessOverlay,
        prefillImageRef,
    } = useQuickAddExpenseStates({ initialMode });

    // Derived lists (search-filtered, sorted)
    const filteredTrips = trips.filter(trip =>
        trip.name.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const filteredFriends = friends
        .filter(f => f.friend?.username?.toLowerCase().includes(searchQuery.toLowerCase()))
        .sort((a, b) => (a.friend?.username || "").localeCompare(b.friend?.username || ""));

    // Controllers — wired in dependency order
    const { handleMagicAdd } = useMagicAdd({
        magicPrompt,
        setAmount,
        setDescription,
        mode,
        friends,
        selectedFriends,
        setSelectedFriends,
        setSplitMode,
        setPaidBy,
        setIsFriendsFormOpen,
        setCustomAmounts,
        setShowManual,
        setHighlightFields,
        setIsMagicLoading,
    });

    const { startListening } = useVoice({
        recognitionRef,
        isListening,
        setIsListening,
        setMagicPrompt,
        handleMagicAdd,
    });

    useAutoStartVoice({
        autoStartVoice,
        isOpen,
        isListening,
        startListening,
    });

    useFetchQuickAddData({
        mode,
        trips,
        friends,
        setTrips,
        setTripsLoading,
        setFriends,
        setFriendsLoading,
        setPaidBy,
    });

    usePrefillEffect({
        isOpen,
        prefill,
        setDescription,
        setAmount,
        setSelectedFriends,
        setIsFriendsFormOpen,
        prefillImageRef,
        setShowManual,
    });

    const { handleSubmit } = useSubmitExpense({
        mode,
        description,
        amount,
        paidBy,
        selectedFriends,
        includeMe,
        splitMode,
        customAmounts,
        prefillImageRef,
        setLoading,
        setSuccessOverlay,
        onClose,
        navigate,
    });

    const { handleGroupSelect } = useGroupSelect({
        description,
        amount,
        onClose,
        navigate,
    });

    const { handleClose } = useHandleClose({
        setMode,
        setDescription,
        setAmount,
        prefillImageRef,
        setMagicPrompt,
        setShowManual,
        setSearchQuery,
        setSuccessOverlay,
        setSelectedFriends,
        setSplitMode,
        setCustomAmounts,
        setPaidBy,
        setIsFriendsFormOpen,
        setIncludeMe,
        onClose,
    });

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            {/* Backdrop */}
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="absolute inset-0 bg-zinc-950/80 backdrop-blur-sm"
                onClick={handleClose}
            />

            {/* Modal Content */}
            <motion.div
                initial={{ opacity: 0, scale: 0.85, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9, y: 10 }}
                transition={{ type: "spring", stiffness: 300, damping: 25 }}
                className="relative w-full max-w-md bg-zinc-900 border border-white/10 rounded-2xl shadow-2xl overflow-hidden"
            >
                {/* ── SUCCESS CELEBRATION OVERLAY ── */}
                <SuccessOverlay successOverlay={successOverlay} mode={mode} />

                {/* ── HEADER ── */}
                <ModalHeader mode={mode} setMode={setMode} handleClose={handleClose} />

                {/* ── BODY ── */}
                <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.15, duration: 0.35, ease: "easeOut" }}
                    className="p-6 flex flex-col gap-5 max-h-[80vh] overflow-y-auto scrollbar-hide"
                >
                    <AnimatePresence mode="wait">
                        {(mode === "personal" || (mode === "friends" && isFriendsFormOpen)) ? (
                            <motion.div
                                key={mode}
                                initial={{ opacity: 0, x: -20 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: -20 }}
                                transition={{ duration: 0.25 }}
                                className="flex flex-col gap-5"
                            >
                                <MagicBox
                                    mode={mode}
                                    isListening={isListening}
                                    startListening={startListening}
                                    magicPrompt={magicPrompt}
                                    setMagicPrompt={setMagicPrompt}
                                    handleMagicAdd={handleMagicAdd}
                                    isMagicLoading={isMagicLoading}
                                />

                                <SplitDetails
                                    mode={mode}
                                    amount={amount}
                                    selectedFriends={selectedFriends}
                                    friends={friends}
                                    splitMode={splitMode}
                                    setSplitMode={setSplitMode}
                                    includeMe={includeMe}
                                    setIncludeMe={setIncludeMe}
                                    setSelectedFriends={setSelectedFriends}
                                    setIsFriendsFormOpen={setIsFriendsFormOpen}
                                />

                                <div className="h-px bg-gradient-to-r from-transparent via-white/5 to-transparent" />

                                <ManualForm
                                    mode={mode}
                                    showManual={showManual}
                                    setShowManual={setShowManual}
                                    amount={amount}
                                    setAmount={setAmount}
                                    description={description}
                                    setDescription={setDescription}
                                    splitMode={splitMode}
                                    customAmounts={customAmounts}
                                    setCustomAmounts={setCustomAmounts}
                                    selectedFriends={selectedFriends}
                                    friends={friends}
                                    includeMe={includeMe}
                                    paidBy={paidBy}
                                    setPaidBy={setPaidBy}
                                    user={user}
                                    loading={loading}
                                    highlightFields={highlightFields}
                                    handleSubmit={handleSubmit}
                                />

                                <div className="h-px bg-gradient-to-r from-transparent via-white/5 to-transparent" />

                                <ModeSwitcher mode={mode} setMode={setMode} />
                            </motion.div>
                        ) : (
                            <SelectionView
                                mode={mode}
                                searchQuery={searchQuery}
                                setSearchQuery={setSearchQuery}
                                filteredTrips={filteredTrips}
                                filteredFriends={filteredFriends}
                                tripsLoading={tripsLoading}
                                friendsLoading={friendsLoading}
                                selectedFriends={selectedFriends}
                                setSelectedFriends={setSelectedFriends}
                                handleGroupSelect={handleGroupSelect}
                                setIsFriendsFormOpen={setIsFriendsFormOpen}
                                setMode={setMode}
                            />
                        )}
                    </AnimatePresence>
                </motion.div>
            </motion.div>
        </div>
    );
};

export default QuickAddExpenseModal;
