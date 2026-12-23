import Cookies from "js-cookie";

/**
 * Resets every piece of modal state back to its initial values, then
 * closes the modal.
 */
export const useHandleClose = ({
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
}) => {
    const handleClose = () => {
        setMode("personal");
        setDescription("");
        setAmount("");
        prefillImageRef.current = null;
        setMagicPrompt("");
        setShowManual(false);
        setSearchQuery("");
        setSuccessOverlay(null);
        setSelectedFriends([]);
        setSplitMode("equally");
        setCustomAmounts({});
        setPaidBy(Cookies.get("id") || "");
        setIsFriendsFormOpen(false);
        setIncludeMe(true);
        onClose();
    };

    return { handleClose };
};
